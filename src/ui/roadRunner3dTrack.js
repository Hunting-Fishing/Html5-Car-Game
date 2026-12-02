import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { create3DTree, create3DStreetlight } from './worldThree3dCity.js';
import { RACER_VEHICLE_MULTIVIEW_ASSETS, JDM_RIM_CATALOG } from '../data/racerVehicleAssetMap.js';
import { publicAsset } from '../data/assetUrl.js';

const threeTexCache = new Map();
function getThreeTexture(url) {
  if (!url || typeof window === 'undefined') return null;
  if (threeTexCache.has(url)) return threeTexCache.get(url);
  try {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    threeTexCache.set(url, tex);
    return tex;
  } catch {
    return null;
  }
}

// ============================================================================
// OFFICIAL THREE.JS GLTFLOADER + MULTIVIEW UV PROJECTION + 3D ANIMATION RIG
// ============================================================================
const gltfLoaderSingleton = typeof window !== 'undefined' ? new GLTFLoader() : null;
const glbModelCache = new Map();

const GLB_ASSET_URLS = {
  wheelRacing: publicAsset('/assets/vendor/kenney/car-kit/Models/GLB%20format/wheel-racing.glb'),
  wheelDark: publicAsset('/assets/vendor/kenney/car-kit/Models/GLB%20format/wheel-dark.glb'),
  wheelTruck: publicAsset('/assets/vendor/kenney/car-kit/Models/GLB%20format/wheel-truck.glb'),
  spoilerAero: publicAsset('/assets/vendor/kenney/car-kit/Models/GLB%20format/debris-spoiler-a.glb'),
  grandStand: publicAsset('/assets/vendor/kenney/kenney_racing-kit/Models/GLTF%20format/grandStandCovered.glb'),
  pitsGarage: publicAsset('/assets/vendor/kenney/kenney_racing-kit/Models/GLTF%20format/pitsGarage.glb'),
  overheadLights: publicAsset('/assets/vendor/kenney/kenney_racing-kit/Models/GLTF%20format/overheadLights.glb'),
  bannerTower: publicAsset('/assets/vendor/kenney/kenney_racing-kit/Models/GLTF%20format/bannerTowerGreen.glb'),
  skyscraperA: publicAsset('/assets/vendor/kenney/kenney_city-kit-commercial_2.1/Models/GLB%20format/building-skyscraper-a.glb'),
  skyscraperB: publicAsset('/assets/vendor/kenney/kenney_city-kit-commercial_2.1/Models/GLB%20format/building-skyscraper-b.glb')
};

function loadNormalizedGLB(url, targetSizeVec3, onReady) {
  if (!url || !gltfLoaderSingleton || typeof window === 'undefined') return;
  let promise = glbModelCache.get(url);
  if (!promise) {
    promise = new Promise((resolve) => {
      gltfLoaderSingleton.load(
        url,
        (gltf) => resolve(gltf?.scene || null),
        undefined,
        () => resolve(null)
      );
    });
    glbModelCache.set(url, promise);
  }
  promise.then((templateScene) => {
    if (!templateScene) return;
    const clone = templateScene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const wrapper = new THREE.Group();
    clone.position.sub(center);
    wrapper.add(clone);

    if (targetSizeVec3 && size.x > 0.001 && size.y > 0.001 && size.z > 0.001) {
      wrapper.scale.set(
        targetSizeVec3.x / size.x,
        targetSizeVec3.y / size.y,
        targetSizeVec3.z / size.z
      );
    }
    wrapper.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    onReady(wrapper);
  });
}

// ============================================================================
// SMOOTH BICUBIC SPLINE-LOFTED 3D AUTOMOTIVE BODY & STUDIO UV CLEARCOAT MAP
// ============================================================================
const STUDIO_CAR_UV_TEX_CACHE = new Map();

function getSmoothCarUVTexture(spec, bodyColorHex) {
  const hexNum = typeof bodyColorHex === 'number' ? bodyColorHex : spec.paint;
  const cacheKey = `${spec.modelCode || spec.kit}:${hexNum.toString(16)}`;
  if (STUDIO_CAR_UV_TEX_CACHE.has(cacheKey)) {
    return STUDIO_CAR_UV_TEX_CACHE.get(cacheKey);
  }
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  const W = 1024;
  const H = 512;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const baseColor = new THREE.Color(hexNum);
  const lightColor = baseColor.clone().lerp(new THREE.Color(0xffffff), 0.22);
  const darkColor = baseColor.clone().multiplyScalar(0.58);
  const sillColor = spec.kit === 'truenoPanda'
    ? '#0b0f19'
    : `#${baseColor.clone().multiplyScalar(0.32).getHexString()}`;

  // 1. Smooth metallic automotive paint gradient across v (0=bottom, 0.5=roof/hood crown, 1=bottom)
  const paintGrad = ctx.createLinearGradient(0, 0, 0, H);
  paintGrad.addColorStop(0.0, '#070a12');
  paintGrad.addColorStop(0.14, sillColor);
  paintGrad.addColorStop(0.24, `#${darkColor.getHexString()}`);
  paintGrad.addColorStop(0.36, `#${baseColor.getHexString()}`);
  paintGrad.addColorStop(0.50, `#${lightColor.getHexString()}`);
  paintGrad.addColorStop(0.64, `#${baseColor.getHexString()}`);
  paintGrad.addColorStop(0.76, `#${darkColor.getHexString()}`);
  paintGrad.addColorStop(0.86, sillColor);
  paintGrad.addColorStop(1.0, '#070a12');
  ctx.fillStyle = paintGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Two-Tone Panda Lower Trim (AE86 Trueno / Retro JDM) or Lower Carbon Rocker Accent
  if (spec.kit === 'truenoPanda') {
    ctx.fillStyle = '#0b0f19';
    ctx.fillRect(0, 0, W, H * 0.255);
    ctx.fillRect(0, H * 0.745, W, H * 0.255);
    ctx.fillStyle = `#${baseColor.getHexString()}`;
    ctx.fillRect(W * 0.14, H * 0.232, W * 0.72, H * 0.012);
    ctx.fillRect(W * 0.14, H * 0.756, W * 0.72, H * 0.012);
  }

  // 3. Optional Centerline Racing Stripe / Carbon Hood Accent
  if (spec.stripeColor) {
    const stripeHex = `#${new THREE.Color(spec.stripeColor).getHexString()}`;
    ctx.fillStyle = stripeHex;
    ctx.fillRect(W * 0.06, H * 0.468, W * 0.88, H * 0.024);
    ctx.fillRect(W * 0.06, H * 0.508, W * 0.88, H * 0.024);
  }

  // 4. Smooth Anti-Aliased Smoked Glass Greenhouse (Windshield, Side Windows, Rear Glass)
  if (spec.kit !== 'f1Monaco') {
    const rawUpper = spec.bodyPts.slice(0, -1).slice().sort((a, b) => a[0] - b[0]);
    const minX = rawUpper[0][0];
    const maxX = rawUpper[rawUpper.length - 1][0];
    const spanX = Math.max(10, maxX - minX);
    const cabXs = (spec.cabinPts || []).map((p) => p[0]);
    const cabMinX = cabXs.length ? Math.min(...cabXs) : -14.5;
    const cabMaxX = cabXs.length ? Math.max(...cabXs) : 10.5;

    const uRear = Math.max(0.14, Math.min(0.45, (cabMinX - minX) / spanX));
    const uFront = Math.max(0.55, Math.min(0.84, (cabMaxX - minX) / spanX));
    const xRear = uRear * W;
    const xFront = uFront * W;
    const xSpan = xFront - xRear;

    const drawGlassShape = (drawPathFn) => {
      ctx.save();
      drawPathFn();
      ctx.fillStyle = '#070d19';
      ctx.fill();
      ctx.clip();
      const glassGrad = ctx.createLinearGradient(xRear, H * 0.25, xFront, H * 0.75);
      glassGrad.addColorStop(0.0, '#0a1426');
      glassGrad.addColorStop(0.38, '#172b47');
      glassGrad.addColorStop(0.52, '#28486e');
      glassGrad.addColorStop(0.68, '#122238');
      glassGrad.addColorStop(1.0, '#070e1b');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      ctx.save();
      drawPathFn();
      ctx.strokeStyle = '#040811';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();
    };

    // Front Windshield (uFront - 0.14*span to uFront, v = 0.37..0.63)
    drawGlassShape(() => {
      ctx.beginPath();
      ctx.roundRect(xFront - xSpan * 0.34, H * 0.375, xSpan * 0.32, H * 0.25, 16);
    });

    // Rear Fastback / Hatch Window (uRear to uRear + 0.32*span, v = 0.385..0.615)
    drawGlassShape(() => {
      ctx.beginPath();
      ctx.roundRect(xRear + xSpan * 0.02, H * 0.385, xSpan * 0.30, H * 0.23, 14);
    });

    // Right & Left Side Windows (v = 0.285..0.362 and v = 0.638..0.715)
    for (const [vTop, vBot] of [[0.282, 0.362], [0.638, 0.718]]) {
      drawGlassShape(() => {
        ctx.beginPath();
        ctx.moveTo(xRear + xSpan * 0.08, H * vTop);
        ctx.lineTo(xFront - xSpan * 0.06, H * vTop);
        ctx.lineTo(xFront - xSpan * 0.16, H * vBot);
        ctx.lineTo(xRear + xSpan * 0.16, H * vBot);
        ctx.closePath();
      });
      // B-Pillar divider bar
      const bPillarX = xRear + xSpan * 0.52;
      ctx.fillStyle = '#080e1a';
      ctx.fillRect(bPillarX - 5, H * vTop, 10, H * (vBot - vTop));
    }

    // Crisp Door & Hood Panel Shutlines
    ctx.strokeStyle = 'rgba(5, 10, 20, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(xFront + 8, H * 0.37, W * 0.92 - (xFront + 8), H * 0.26, 12);
    ctx.stroke();

    // Front Intake Grille Mesh at Nose (u > 0.935)
    ctx.fillStyle = '#060a12';
    ctx.beginPath();
    ctx.roundRect(W * 0.945, H * 0.16, W * 0.048, H * 0.14, 6);
    ctx.roundRect(W * 0.945, H * 0.70, W * 0.048, H * 0.14, 6);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  STUDIO_CAR_UV_TEX_CACHE.set(cacheKey, tex);
  return tex;
}

function buildSmoothLoftedCarBody(spec, paintMat, glassMat, carbonMat) {
  const bodyGroup = new THREE.Group();

  // Extract monotonic upper silhouette points from rear bumper to front nose
  const rawUpper = spec.bodyPts.slice(0, -1).slice().sort((a, b) => a[0] - b[0]);
  const minX = rawUpper[0][0];
  const maxX = rawUpper[rawUpper.length - 1][0];
  const spanX = Math.max(10, maxX - minX);
  const baseSillY = Math.min(spec.bodyPts[0][1], spec.bodyPts[spec.bodyPts.length - 1][1]);

  const upperSpline = new THREE.SplineCurve(
    rawUpper.map(([px, py]) => new THREE.Vector2(px, py))
  );

  // Pre-sample & Gaussian-smooth the longitudinal roof/hood/trunk profile
  const Nx = 80;
  const xSamples = new Float32Array(Nx + 1);
  const rawTopY = new Float32Array(Nx + 1);
  for (let i = 0; i <= Nx; i += 1) {
    const u = i / Nx;
    // Cosine cluster near nose and tail for ultra-smooth rounded bumpers
    const s = 0.5 - 0.5 * Math.cos(u * Math.PI);
    const x = minX + s * spanX;
    xSamples[i] = x;

    let bestY = baseSillY + 4;
    const steps = 160;
    let bestDist = Infinity;
    for (let k = 0; k <= steps; k += 1) {
      const pt = upperSpline.getPoint(k / steps);
      const d = Math.abs(pt.x - x);
      if (d < bestDist) {
        bestDist = d;
        bestY = pt.y;
      }
    }
    rawTopY[i] = bestY;
  }

  const smoothTopY = new Float32Array(Nx + 1);
  for (let i = 0; i <= Nx; i += 1) {
    let sum = 0;
    let wSum = 0;
    for (let k = -4; k <= 4; k += 1) {
      const idx = Math.max(0, Math.min(Nx, i + k));
      const w = Math.exp(-(k * k) / 4.5);
      sum += rawTopY[idx] * w;
      wSum += w;
    }
    smoothTopY[i] = sum / wSum;
  }

  const wxRear = spec.wheelX?.[0] ?? -14.4;
  const wxFront = spec.wheelX?.[1] ?? 14.8;
  const wheelArchR = (spec.wheelRadius || 5.1) * 1.18;

  const Nv = 64;
  const vertCount = (Nx + 1) * (Nv + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  for (let i = 0; i <= Nx; i += 1) {
    const x = xSamples[i];
    const u = (x - minX) / spanX;

    // Smooth nose/tail rounding envelope (prevents flat front/rear faces)
    const endRound = Math.pow(Math.sin(Math.max(0.004, Math.min(0.996, u)) * Math.PI), 0.24);
    const planTaper = 0.74 + 0.26 * Math.pow(Math.sin(Math.max(0.02, Math.min(0.98, u)) * Math.PI), 0.35);

    // Muscular widebody fender flares over front and rear axles
    const rearFlare = Math.exp(-Math.pow((x - wxRear) / 5.8, 2));
    const frontFlare = Math.exp(-Math.pow((x - wxFront) / 5.8, 2));
    const doorPinch = Math.exp(-Math.pow((x - 0.5 * (wxRear + wxFront)) / 6.5, 2));
    const wideFlare = (rearFlare * 1.35 + frontFlare * 1.25 - doorPinch * 0.42);

    // Wheel well arch cutout along the lower sill
    const dRear = Math.abs(x - wxRear);
    const dFront = Math.abs(x - wxFront);
    const archRear = dRear < wheelArchR ? Math.sqrt(Math.max(0, wheelArchR * wheelArchR - dRear * dRear)) * 0.56 : 0;
    const archFront = dFront < wheelArchR ? Math.sqrt(Math.max(0, wheelArchR * wheelArchR - dFront * dFront)) * 0.56 : 0;
    const wheelArchLift = Math.max(archRear, archFront);

    // Lower bumper sweep at nose and tail
    const bumperSweep = u < 0.09
      ? Math.pow((0.09 - u) / 0.09, 2) * 1.5
      : u > 0.90
        ? Math.pow((u - 0.90) / 0.10, 2) * 1.35
        : 0;

    const yBottomCenter = baseSillY + bumperSweep;
    const yOuterSill = baseSillY + bumperSweep + wheelArchLift * 0.85;
    const yProfileTop = smoothTopY[i];

    // Beltline shoulder flows smoothly from rear deck to front hood
    const rawBelt = 9.4 - u * 1.15 + (rearFlare * 0.52 + frontFlare * 0.40);
    const yShoulder = Math.min(yProfileTop - 0.45, Math.max(yOuterSill + 1.8, rawBelt));
    const yMidFlank = yOuterSill + (yShoulder - yOuterSill) * 0.52;

    const halfWBottom = ((spec.bodyWidth * 0.46) * planTaper + wideFlare * 0.65) * endRound;
    const halfWFlank = ((spec.fenderWidth * 0.50) * planTaper + wideFlare) * endRound;
    const halfWShoulder = ((spec.bodyWidth * 0.49) * planTaper + wideFlare * 0.55) * endRound;
    const cabinFactor = Math.max(0, Math.min(1, (yProfileTop - yShoulder) / 5.5));
    const halfWRoof = (spec.bodyWidth * (0.44 - cabinFactor * 0.085)) * planTaper * endRound;
    const crownH = (0.42 + cabinFactor * 0.25) * endRound;

    // 10-point symmetric closed cross-section spline in (Z, Y)
    const sectionCtrl = [
      new THREE.Vector2(0, yBottomCenter),
      new THREE.Vector2(halfWBottom * 0.92, yOuterSill),
      new THREE.Vector2(halfWFlank, yMidFlank),
      new THREE.Vector2(halfWShoulder, yShoulder),
      new THREE.Vector2(halfWRoof, yProfileTop - 0.22 * endRound),
      new THREE.Vector2(0, yProfileTop + crownH),
      new THREE.Vector2(-halfWRoof, yProfileTop - 0.22 * endRound),
      new THREE.Vector2(-halfWShoulder, yShoulder),
      new THREE.Vector2(-halfWFlank, yMidFlank),
      new THREE.Vector2(-halfWBottom * 0.92, yOuterSill),
      new THREE.Vector2(0, yBottomCenter)
    ];
    const sectionCurve = new THREE.SplineCurve(sectionCtrl);
    const ringPts = sectionCurve.getPoints(Nv);

    for (let j = 0; j <= Nv; j += 1) {
      const v = j / Nv;
      const pt = ringPts[j];
      const idx = (i * (Nv + 1) + j) * 3;
      positions[idx] = x;
      positions[idx + 1] = pt.y;
      positions[idx + 2] = pt.x;

      uvs[(i * (Nv + 1) + j) * 2] = u;
      uvs[(i * (Nv + 1) + j) * 2 + 1] = v;
    }
  }

  for (let i = 0; i < Nx; i += 1) {
    for (let j = 0; j < Nv; j += 1) {
      const a = i * (Nv + 1) + j;
      const b = (i + 1) * (Nv + 1) + j;
      const c = (i + 1) * (Nv + 1) + (j + 1);
      const d = i * (Nv + 1) + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  bodyGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  bodyGeo.setIndex(indices);
  bodyGeo.computeVertexNormals();

  const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);

  // Smooth Dark 3D Wheel-Well Housing Liners inside all 4 wheel arches
  const linerGeo = new THREE.CylinderGeometry(
    (spec.wheelRadius || 5.1) * 1.12,
    (spec.wheelRadius || 5.1) * 1.12,
    spec.fenderWidth * 0.94,
    28,
    1,
    false,
    0,
    Math.PI
  );
  linerGeo.rotateX(Math.PI / 2);
  for (const wx of [wxRear, wxFront]) {
    const liner = new THREE.Mesh(linerGeo, carbonMat);
    liner.position.set(wx, (spec.wheelRadius || 5.1) * 0.98, 0);
    bodyGroup.add(liner);
  }

  return bodyGroup;
}

export const RR_VEHICLE_TO_3D_KEY = {
  hatchback: 'hatchback',
  greenCompact: 'greenCompact',
  cityTaxi: 'cityTaxi',
  pickup: 'pickup',
  rallyLite: 'rallyLite',
  serviceVan: 'serviceVan',
  desertRunner: 'desertRunner',
  offroad: 'offroad',
  exportVan: 'exportVan',
  race: 'race',
  mountainCourier: 'mountainCourier',
  superCoupe: 'superCoupe',
  f1Monaco: 'f1Monaco',
  rx7Fd: 'rx7Fd',
  gtrR34Blue: 'gtrR34Blue',
  gtrR32Gunmetal: 'gtrR32Gunmetal',
  evoTme: 'evoTme',
  z33Orange: 'z33Orange',
  rx7Fc: 'rx7Fc',
  quattroB2: 'quattroB2',
  deltaIntegrale: 'deltaIntegrale',
  celicaGt4: 'celicaGt4',
  focusWrc: 'focusWrc',
  mr2Sw20: 'mr2Sw20',
  naMuscle: 'rx7Fd',
  jdmCoupe: 'gtrR34Blue'
};

export const SHOWROOM_LIVERIES = [
  { key: 'factory', label: 'Factory Spec', hex: null, swatch: 'linear-gradient(135deg,#38bdf8,#f59e0b)' },
  { key: 'sunset', label: 'Sunset Circuit', hex: 0xff6b35, css: '#ff6b35', swatch: '#ff6b35' },
  { key: 'bayside', label: 'Bayside Blue', hex: 0x2563eb, css: '#2563eb', swatch: '#2563eb' },
  { key: 'rosso', label: 'Rosso Corsa', hex: 0xef4444, css: '#ef4444', swatch: '#ef4444' },
  { key: 'championship', label: 'Champ White', hex: 0xf8fafc, css: '#f8fafc', swatch: '#f8fafc' },
  { key: 'midnight', label: 'Midnight Purple', hex: 0x9333ea, css: '#9333ea', swatch: '#9333ea' },
  { key: 'apex', label: 'Apex Emerald', hex: 0x10b981, css: '#10b981', swatch: '#10b981' }
];

export const SHOWROOM_CAM_PRESETS = {
  front34: { pos: [54, 21, 58], look: [0, 6.5, 0], label: '3/4 STUDIO' },
  side: { pos: [0, 14, 74], look: [0, 6.5, 0], label: 'SIDE PROFILE' },
  rear: { pos: [-56, 20, 48], look: [0, 6.5, 0], label: 'REAR AERO' },
  top: { pos: [18, 68, 28], look: [0, 4, 0], label: 'MONACO TOP' }
};

// ============================================================================
// TRUE SCULPTED 3D AUTOMOTIVE SPECIFICATIONS & CONTOUR PROFILES
// (+X is front of car, +Y is up, Z is width)
// ============================================================================
const TRUE_VEHICLE_SPECS = {
  hatchback: {
    modelCode: 'AE86 TRUENO',
    origin: 'TOUGE PANDA GT-APEX',
    paint: 0xf8fafc,
    accent: 0x1e293b,
    rimColor: 0xd97706,
    caliper: 0xef4444,
    spokes: 6,
    bodyWidth: 16.5,
    fenderWidth: 20.6,
    wheelRadius: 5.0,
    wheelWidth: 3.4,
    wheelX: [-13.5, 14.2],
    kit: 'typeR',
    bodyPts: [
      [-21, 3.2], [-22, 7.5], [-19.5, 14.8], [-15.5, 16.2], [1.5, 16.0],
      [10.5, 10.2], [20.5, 8.2], [22.8, 5.6], [22.5, 2.8], [-21, 2.8]
    ],
    cabinPts: [
      [-17.5, 9.8], [-14.2, 15.6], [0.8, 15.4], [9.5, 10.0], [-17.5, 9.8]
    ]
  },
  greenCompact: {
    modelCode: 'S15 SPEC-R',
    origin: 'JDM DRIFT COUPE',
    paint: 0x10b981,
    accent: 0xfacc15,
    rimColor: 0xeab308,
    caliper: 0xef4444,
    spokes: 10,
    bodyWidth: 17.2,
    fenderWidth: 21.4,
    wheelRadius: 5.1,
    wheelWidth: 3.6,
    wheelX: [-14.5, 14.8],
    kit: 'driftCoupe',
    bodyPts: [
      [-23.5, 3.2], [-23.8, 8.8], [-16.0, 9.6], [-8.5, 14.8], [3.5, 14.8],
      [11.5, 9.6], [22.5, 8.0], [24.2, 5.2], [23.8, 2.7], [-23.5, 2.7]
    ],
    cabinPts: [
      [-14.5, 9.4], [-7.8, 14.3], [2.8, 14.3], [10.8, 9.4], [-14.5, 9.4]
    ]
  },
  cityTaxi: {
    modelCode: 'FAIRLADY 240Z',
    origin: 'S30 WANGAN CLASSIC',
    paint: 0x166534,
    accent: 0xe2e8f0,
    rimColor: 0xe2e8f0,
    caliper: 0xf59e0b,
    spokes: 10,
    bodyWidth: 17.4,
    fenderWidth: 21.0,
    wheelRadius: 5.0,
    wheelWidth: 3.3,
    wheelX: [-14.5, 14.5],
    kit: 'vipTaxi',
    bodyPts: [
      [-23.5, 3.2], [-23.2, 9.4], [-16.2, 10.0], [-10.5, 15.5], [5.0, 15.5],
      [12.0, 9.8], [22.5, 8.4], [24.0, 5.6], [23.6, 2.8], [-23.5, 2.8]
    ],
    cabinPts: [
      [-15.0, 9.8], [-9.8, 15.0], [4.2, 15.0], [11.2, 9.6], [-15.0, 9.8]
    ]
  },
  pickup: {
    modelCode: 'F-150 RAPTOR',
    origin: 'BAJA 4X4 CREW',
    paint: 0x2563eb,
    accent: 0xf97316,
    rimColor: 0x94a3b8,
    caliper: 0xf97316,
    spokes: 8,
    bodyWidth: 19.0,
    fenderWidth: 23.6,
    wheelRadius: 6.2,
    wheelWidth: 4.4,
    wheelX: [-15.2, 15.5],
    kit: 'raptorPickup',
    bodyPts: [
      [-24.5, 4.4], [-24.5, 11.6], [-6.5, 11.6], [-6.2, 18.2], [9.5, 18.2],
      [14.5, 11.8], [24.2, 11.0], [25.2, 7.2], [24.4, 4.2], [-24.5, 4.2]
    ],
    cabinPts: [
      [-5.4, 11.6], [-5.2, 17.5], [8.6, 17.5], [13.6, 11.6], [-5.4, 11.6]
    ]
  },
  rallyLite: {
    modelCode: 'WRX STI WRC',
    origin: 'AWD RALLY LEGEND',
    paint: 0x0284c7,
    accent: 0xfacc15,
    rimColor: 0xeab308,
    caliper: 0xef4444,
    spokes: 10,
    bodyWidth: 17.6,
    fenderWidth: 22.0,
    wheelRadius: 5.2,
    wheelWidth: 3.7,
    wheelX: [-14.2, 14.6],
    kit: 'wrcRally',
    bodyPts: [
      [-23.0, 3.2], [-23.2, 9.6], [-15.8, 10.2], [-9.2, 15.6], [4.2, 15.6],
      [11.8, 10.0], [22.2, 8.6], [23.8, 5.6], [23.4, 2.9], [-23.0, 2.9]
    ],
    cabinPts: [
      [-14.5, 10.0], [-8.4, 15.0], [3.5, 15.0], [11.0, 9.8], [-14.5, 10.0]
    ]
  },
  serviceVan: {
    modelCode: 'HI-ACE TRD PIT',
    origin: 'MOBILE DYNO VAN',
    paint: 0xf8fafc,
    accent: 0x0284c7,
    rimColor: 0xcbd5e1,
    caliper: 0x0284c7,
    spokes: 6,
    bodyWidth: 18.2,
    fenderWidth: 21.4,
    wheelRadius: 5.0,
    wheelWidth: 3.5,
    wheelX: [-14.5, 14.5],
    kit: 'pitVan',
    bodyPts: [
      [-23.5, 3.2], [-23.2, 17.6], [14.5, 17.6], [21.8, 11.0], [23.5, 7.2],
      [23.2, 3.0], [-23.5, 3.0]
    ],
    cabinPts: [
      [-21.5, 11.0], [-21.2, 16.8], [13.8, 16.8], [20.8, 11.0], [-21.5, 11.0]
    ]
  },
  desertRunner: {
    modelCode: 'BAJA TROPHY #365',
    origin: 'SCORE PRE-RUNNER',
    paint: 0xea580c,
    accent: 0xfacc15,
    rimColor: 0xfacc15,
    caliper: 0xef4444,
    spokes: 8,
    bodyWidth: 19.4,
    fenderWidth: 24.4,
    wheelRadius: 6.5,
    wheelWidth: 4.6,
    wheelX: [-15.4, 15.8],
    kit: 'bajaTrophy',
    bodyPts: [
      [-24.0, 5.0], [-22.5, 11.8], [-6.8, 11.8], [-4.5, 18.0], [8.8, 18.0],
      [14.8, 12.2], [24.2, 11.4], [25.6, 8.2], [23.8, 4.8], [-24.0, 4.8]
    ],
    cabinPts: [
      [-5.5, 11.8], [-3.8, 17.3], [8.0, 17.3], [13.8, 12.0], [-5.5, 11.8]
    ]
  },
  offroad: {
    modelCode: 'BRONCO RAPTOR',
    origin: 'OVERLAND 4X4 RIG',
    paint: 0x15803d,
    accent: 0xfacc15,
    rimColor: 0x94a3b8,
    caliper: 0xeab308,
    spokes: 8,
    bodyWidth: 19.2,
    fenderWidth: 24.0,
    wheelRadius: 6.4,
    wheelWidth: 4.5,
    wheelX: [-15.0, 15.4],
    kit: 'overland4x4',
    bodyPts: [
      [-23.5, 4.6], [-23.2, 18.0], [10.5, 18.0], [14.8, 12.0], [23.8, 11.4],
      [24.8, 7.6], [24.0, 4.4], [-23.5, 4.4]
    ],
    cabinPts: [
      [-21.5, 11.8], [-21.2, 17.2], [9.6, 17.2], [13.8, 11.8], [-21.5, 11.8]
    ]
  },
  exportVan: {
    modelCode: '365 AERO HAULER',
    origin: 'FACTORY TRANSPORTER',
    paint: 0x0369a1,
    accent: 0xf59e0b,
    rimColor: 0xe2e8f0,
    caliper: 0x38bdf8,
    spokes: 8,
    bodyWidth: 19.6,
    fenderWidth: 22.8,
    wheelRadius: 5.5,
    wheelWidth: 3.8,
    wheelX: [-15.5, 15.5],
    kit: 'aeroHauler',
    bodyPts: [
      [-25.0, 3.6], [-25.0, 19.5], [8.0, 19.5], [8.0, 15.2], [13.2, 18.2],
      [20.5, 16.0], [24.2, 10.4], [24.5, 3.6], [-25.0, 3.6]
    ],
    cabinPts: [
      [13.8, 10.6], [13.8, 15.8], [20.2, 15.4], [23.5, 10.6], [13.8, 10.6]
    ]
  },
  race: {
    modelCode: 'GT-R R34 Z-TUNE',
    origin: 'WIDEBODY TWIN-TURBO',
    paint: 0x7e22ce,
    accent: 0x38bdf8,
    rimColor: 0xf8fafc,
    caliper: 0xeab308,
    spokes: 6,
    bodyWidth: 17.8,
    fenderWidth: 22.6,
    wheelRadius: 5.2,
    wheelWidth: 3.8,
    wheelX: [-14.6, 15.0],
    kit: 'gtrWidebody',
    bodyPts: [
      [-24.0, 2.8], [-24.2, 9.6], [-16.2, 10.0], [-9.2, 15.0], [3.5, 15.0],
      [11.5, 9.8], [23.2, 8.4], [24.8, 5.4], [24.4, 2.6], [-24.0, 2.6]
    ],
    cabinPts: [
      [-14.8, 9.8], [-8.5, 14.5], [2.8, 14.5], [10.8, 9.6], [-14.8, 9.8]
    ]
  },
  mountainCourier: {
    modelCode: 'RAM 3500 DUALLY',
    origin: 'HD RECOVERY RIG',
    paint: 0xe11d48,
    accent: 0xfacc15,
    rimColor: 0xe2e8f0,
    caliper: 0xfacc15,
    spokes: 8,
    bodyWidth: 19.6,
    fenderWidth: 24.8,
    wheelRadius: 6.1,
    wheelWidth: 4.5,
    wheelX: [-15.5, 15.8],
    kit: 'duallyWrecker',
    bodyPts: [
      [-24.8, 4.2], [-24.5, 11.4], [-5.8, 11.4], [-5.5, 18.2], [9.2, 18.2],
      [14.2, 11.8], [24.2, 11.0], [25.2, 7.0], [24.5, 4.0], [-24.8, 4.0]
    ],
    cabinPts: [
      [-4.8, 11.4], [-4.5, 17.5], [8.4, 17.5], [13.4, 11.6], [-4.8, 11.4]
    ]
  },
  superCoupe: {
    modelCode: 'NSX TYPE-R NA1',
    origin: 'MID-ENGINE VTEC',
    paint: 0xdc2626,
    accent: 0x0f172a,
    rimColor: 0x38bdf8,
    caliper: 0xef4444,
    spokes: 7,
    bodyWidth: 18.4,
    fenderWidth: 23.2,
    wheelRadius: 5.3,
    wheelWidth: 4.0,
    wheelX: [-14.8, 15.2],
    kit: 'gt3Exotic',
    bodyPts: [
      [-24.2, 2.6], [-24.0, 9.0], [-11.5, 11.2], [-3.8, 13.8], [6.2, 13.6],
      [15.2, 8.6], [23.8, 6.8], [25.5, 4.2], [24.8, 2.4], [-24.2, 2.4]
    ],
    cabinPts: [
      [-9.5, 10.2], [-3.0, 13.3], [5.5, 13.2], [14.2, 8.4], [-9.5, 10.2]
    ]
  },
  f1Monaco: {
    modelCode: 'A80 SUPRA GT',
    origin: 'JDM GT FLAGSHIP',
    paint: 0xfacc15,
    accent: 0x0f172a,
    rimColor: 0xe2e8f0,
    caliper: 0xef4444,
    spokes: 5,
    bodyWidth: 18.0,
    fenderWidth: 22.8,
    wheelRadius: 5.2,
    wheelWidth: 3.8,
    wheelX: [-14.6, 15.0],
    kit: 'gtrWidebody',
    bodyPts: [
      [-24.0, 2.8], [-24.2, 9.6], [-16.2, 10.0], [-9.2, 15.0], [3.5, 15.0],
      [11.5, 9.8], [23.2, 8.4], [24.8, 5.4], [24.4, 2.6], [-24.0, 2.6]
    ],
    cabinPts: [
      [-14.8, 9.8], [-8.5, 14.5], [2.8, 14.5], [10.8, 9.6], [-14.8, 9.8]
    ]
  },
  rx7Fd: {
    modelCode: 'FD3S EFINI RX-7',
    origin: 'TWIN-ROTARY TURBO',
    paint: 0xef4444,
    accent: 0x0f172a,
    rimColor: 0xe2e8f0,
    caliper: 0xfacc15,
    spokes: 5,
    bodyWidth: 17.6,
    fenderWidth: 22.2,
    wheelRadius: 5.1,
    wheelWidth: 3.7,
    wheelX: [-14.4, 14.8],
    kit: 'driftCoupe',
    bodyPts: [
      [-23.8, 2.8], [-23.6, 9.2], [-15.8, 9.8], [-8.5, 14.6], [3.2, 14.6],
      [11.8, 9.4], [23.0, 7.8], [24.6, 5.0], [24.0, 2.6], [-23.8, 2.6]
    ],
    cabinPts: [
      [-14.5, 9.6], [-7.8, 14.1], [2.5, 14.1], [11.0, 9.2], [-14.5, 9.6]
    ]
  },
  gtrR34Blue: {
    modelCode: 'BNR34 V-SPEC II',
    origin: 'BAYSIDE BLUE AWD',
    paint: 0x2563eb,
    accent: 0xf8fafc,
    rimColor: 0xe2e8f0,
    caliper: 0xfacc15,
    spokes: 6,
    bodyWidth: 17.8,
    fenderWidth: 22.6,
    wheelRadius: 5.2,
    wheelWidth: 3.8,
    wheelX: [-14.6, 15.0],
    kit: 'gtrWidebody',
    bodyPts: [
      [-24.0, 2.8], [-24.2, 9.6], [-16.2, 10.0], [-9.2, 15.0], [3.5, 15.0],
      [11.5, 9.8], [23.2, 8.4], [24.8, 5.4], [24.4, 2.6], [-24.0, 2.6]
    ],
    cabinPts: [
      [-14.8, 9.8], [-8.5, 14.5], [2.8, 14.5], [10.8, 9.6], [-14.8, 9.8]
    ]
  },
  gtrR32Gunmetal: {
    modelCode: 'BNR32 GROUP-A',
    origin: 'GODZILLA AWD',
    paint: 0x475569,
    accent: 0xef4444,
    rimColor: 0x94a3b8,
    caliper: 0xfacc15,
    spokes: 5,
    bodyWidth: 17.4,
    fenderWidth: 22.0,
    wheelRadius: 5.1,
    wheelWidth: 3.7,
    wheelX: [-14.4, 14.8],
    kit: 'gtrWidebody',
    bodyPts: [
      [-23.6, 2.8], [-23.8, 9.4], [-15.8, 9.8], [-9.0, 14.8], [3.4, 14.8],
      [11.4, 9.6], [22.8, 8.2], [24.4, 5.2], [24.0, 2.6], [-23.6, 2.6]
    ],
    cabinPts: [
      [-14.6, 9.6], [-8.2, 14.3], [2.6, 14.3], [10.6, 9.4], [-14.6, 9.6]
    ]
  },
  evoTme: {
    modelCode: 'CP9A EVO VI TME',
    origin: 'WRC RALLY SEDAN',
    paint: 0xdc2626,
    accent: 0xf8fafc,
    rimColor: 0xf8fafc,
    caliper: 0xef4444,
    spokes: 8,
    bodyWidth: 17.6,
    fenderWidth: 22.0,
    wheelRadius: 5.2,
    wheelWidth: 3.7,
    wheelX: [-14.2, 14.6],
    kit: 'wrcRally',
    bodyPts: [
      [-23.0, 3.2], [-23.2, 9.6], [-15.8, 10.2], [-9.2, 15.6], [4.2, 15.6],
      [11.8, 10.0], [22.2, 8.6], [23.8, 5.6], [23.4, 2.9], [-23.0, 2.9]
    ],
    cabinPts: [
      [-14.5, 10.0], [-8.4, 15.0], [3.5, 15.0], [11.0, 9.8], [-14.5, 10.0]
    ]
  },
  z33Orange: {
    modelCode: 'Z33 FAIRLADY 350Z',
    origin: 'VQ35 TRACK COUPE',
    paint: 0xf97316,
    accent: 0x0f172a,
    rimColor: 0xe2e8f0,
    caliper: 0xf59e0b,
    spokes: 5,
    bodyWidth: 17.8,
    fenderWidth: 22.2,
    wheelRadius: 5.1,
    wheelWidth: 3.7,
    wheelX: [-14.4, 14.8],
    kit: 'driftCoupe',
    bodyPts: [
      [-23.5, 3.2], [-23.8, 8.8], [-16.0, 9.6], [-8.5, 14.8], [3.5, 14.8],
      [11.5, 9.6], [22.5, 8.0], [24.2, 5.2], [23.8, 2.7], [-23.5, 2.7]
    ],
    cabinPts: [
      [-14.5, 9.4], [-7.8, 14.3], [2.8, 14.3], [10.8, 9.4], [-14.5, 9.4]
    ]
  },
  rx7Fc: {
    modelCode: 'FC3S SAVANNA TURBO',
    origin: 'RETRO ROTARY COUPE',
    paint: 0xf8fafc,
    accent: 0x0f172a,
    rimColor: 0xcbd5e1,
    caliper: 0xef4444,
    spokes: 5,
    bodyWidth: 17.2,
    fenderWidth: 21.4,
    wheelRadius: 5.0,
    wheelWidth: 3.5,
    wheelX: [-14.2, 14.6],
    kit: 'driftCoupe',
    bodyPts: [
      [-23.5, 3.2], [-23.8, 8.8], [-16.0, 9.6], [-8.5, 14.8], [3.5, 14.8],
      [11.5, 9.6], [22.5, 8.0], [24.2, 5.2], [23.8, 2.7], [-23.5, 2.7]
    ],
    cabinPts: [
      [-14.5, 9.4], [-7.8, 14.3], [2.8, 14.3], [10.8, 9.4], [-14.5, 9.4]
    ]
  },
  quattroB2: {
    modelCode: 'SPORT QUATTRO B2',
    origin: 'GROUP B AWD LEGEND',
    paint: 0xf8fafc,
    accent: 0xef4444,
    rimColor: 0xe2e8f0,
    caliper: 0xef4444,
    spokes: 10,
    bodyWidth: 17.6,
    fenderWidth: 22.2,
    wheelRadius: 5.1,
    wheelWidth: 3.7,
    wheelX: [-14.0, 14.4],
    kit: 'wrcRally',
    bodyPts: [
      [-23.0, 3.2], [-23.2, 9.6], [-15.8, 10.2], [-9.2, 15.6], [4.2, 15.6],
      [11.8, 10.0], [22.2, 8.6], [23.8, 5.6], [23.4, 2.9], [-23.0, 2.9]
    ],
    cabinPts: [
      [-14.5, 10.0], [-8.4, 15.0], [3.5, 15.0], [11.0, 9.8], [-14.5, 10.0]
    ]
  },
  deltaIntegrale: {
    modelCode: 'DELTA HF INTEGRALE',
    origin: 'EVOLUZIONE RALLY',
    paint: 0xdc2626,
    accent: 0xfacc15,
    rimColor: 0xe2e8f0,
    caliper: 0xef4444,
    spokes: 8,
    bodyWidth: 17.2,
    fenderWidth: 21.8,
    wheelRadius: 5.0,
    wheelWidth: 3.6,
    wheelX: [-13.8, 14.2],
    kit: 'typeR',
    bodyPts: [
      [-21, 3.2], [-22, 7.5], [-19.5, 14.8], [-15.5, 16.2], [1.5, 16.0],
      [10.5, 10.2], [20.5, 8.2], [22.8, 5.6], [22.5, 2.8], [-21, 2.8]
    ],
    cabinPts: [
      [-17.5, 9.8], [-14.2, 15.6], [0.8, 15.4], [9.5, 10.0], [-17.5, 9.8]
    ]
  },
  celicaGt4: {
    modelCode: 'ST205 CELICA GT-FOUR',
    origin: 'WRC HOMOLOGATION',
    paint: 0xf8fafc,
    accent: 0xef4444,
    rimColor: 0xe2e8f0,
    caliper: 0xef4444,
    spokes: 5,
    bodyWidth: 17.4,
    fenderWidth: 21.8,
    wheelRadius: 5.1,
    wheelWidth: 3.6,
    wheelX: [-14.2, 14.6],
    kit: 'wrcRally',
    bodyPts: [
      [-23.5, 3.2], [-23.8, 8.8], [-16.0, 9.6], [-8.5, 14.8], [3.5, 14.8],
      [11.5, 9.6], [22.5, 8.0], [24.2, 5.2], [23.8, 2.7], [-23.5, 2.7]
    ],
    cabinPts: [
      [-14.5, 9.4], [-7.8, 14.3], [2.8, 14.3], [10.8, 9.4], [-14.5, 9.4]
    ]
  },
  focusWrc: {
    modelCode: 'FOCUS RS WRC',
    origin: 'RALLY HATCHBACK',
    paint: 0x65a30d,
    accent: 0xfacc15,
    rimColor: 0xf8fafc,
    caliper: 0xef4444,
    spokes: 10,
    bodyWidth: 17.2,
    fenderWidth: 21.6,
    wheelRadius: 5.0,
    wheelWidth: 3.6,
    wheelX: [-13.8, 14.2],
    kit: 'typeR',
    bodyPts: [
      [-21, 3.2], [-22, 7.5], [-19.5, 14.8], [-15.5, 16.2], [1.5, 16.0],
      [10.5, 10.2], [20.5, 8.2], [22.8, 5.6], [22.5, 2.8], [-21, 2.8]
    ],
    cabinPts: [
      [-17.5, 9.8], [-14.2, 15.6], [0.8, 15.4], [9.5, 10.0], [-17.5, 9.8]
    ]
  },
  mr2Sw20: {
    modelCode: 'SW20 MR2 TURBO',
    origin: 'MID-ENGINE JDM',
    paint: 0xdc2626,
    accent: 0x0f172a,
    rimColor: 0xe2e8f0,
    caliper: 0xfacc15,
    spokes: 5,
    bodyWidth: 17.2,
    fenderWidth: 21.6,
    wheelRadius: 5.0,
    wheelWidth: 3.6,
    wheelX: [-14.2, 14.6],
    kit: 'gt3Exotic',
    bodyPts: [
      [-24.2, 2.6], [-24.0, 9.0], [-11.5, 11.2], [-3.8, 13.8], [6.2, 13.6],
      [15.2, 8.6], [23.8, 6.8], [25.5, 4.2], [24.8, 2.4], [-24.2, 2.4]
    ],
    cabinPts: [
      [-9.5, 10.2], [-3.0, 13.3], [5.5, 13.2], [14.2, 8.4], [-9.5, 10.2]
    ]
  }
};

export function getTrueVehicleSpec(vehicleKey = 'hatchback') {
  const mapped = RR_VEHICLE_TO_3D_KEY[vehicleKey] || vehicleKey;
  return TRUE_VEHICLE_SPECS[mapped] || TRUE_VEHICLE_SPECS.hatchback;
}

function buildExtrudedProfile(pts, width, bevelSize = 1.2, bevelThickness = 1.4, material) {
  const shape = new THREE.Shape();
  pts.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const depth = Math.max(2, width - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize,
    bevelThickness
  });
  geo.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createSmoothAirfoilWing(width, chord = 4.2, thickness = 0.72, material) {
  const shape = new THREE.Shape();
  const c2 = chord * 0.5;
  shape.moveTo(c2, 0);
  shape.quadraticCurveTo(c2 * 0.35, thickness * 0.85, -c2 * 0.7, thickness * 0.45);
  shape.quadraticCurveTo(-c2, thickness * 0.75, -c2, thickness * 0.35);
  shape.quadraticCurveTo(-c2 * 0.3, -thickness * 0.45, c2, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelSegments: 6,
    steps: 1,
    bevelSize: 0.22,
    bevelThickness: 0.25,
    curveSegments: 20
  });
  geo.translate(0, 0, -width * 0.5);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createTrue3DWheel(radius, width, rimColor, caliperColor, spokes = 6, isF1 = false, wheelTexUrl = null) {
  const wheelGroup = new THREE.Group();
  const hw = width * 0.5;
  const rInner = radius * 0.67;

  // 1. Smooth Lathe-Turned Toroidal Rubber Tire with Rounded Tread Shoulders & Sidewall Bulge
  const tireCtrl = [
    new THREE.Vector2(rInner, -hw * 0.86),
    new THREE.Vector2(radius * 0.84, -hw * 0.98),
    new THREE.Vector2(radius * 0.96, -hw * 0.88),
    new THREE.Vector2(radius, -hw * 0.58),
    new THREE.Vector2(radius, 0),
    new THREE.Vector2(radius, hw * 0.58),
    new THREE.Vector2(radius * 0.96, hw * 0.88),
    new THREE.Vector2(radius * 0.84, hw * 0.98),
    new THREE.Vector2(rInner, hw * 0.86)
  ];
  const tireProfile = new THREE.SplineCurve(tireCtrl).getPoints(22);
  const tireGeo = new THREE.LatheGeometry(tireProfile, 36);
  tireGeo.rotateX(Math.PI / 2);
  tireGeo.computeVertexNormals();
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.72,
    metalness: 0.12,
    side: THREE.DoubleSide
  });
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  wheelGroup.add(tire);

  // 2. Smooth Deep-Dish Stepped Metallic Alloy Rim Barrel (LatheGeometry)
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: rimColor,
    metalness: 0.88,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06
  });
  const barrelCtrl = [
    new THREE.Vector2(rInner * 1.02, -hw * 0.90),
    new THREE.Vector2(rInner * 0.94, -hw * 0.72),
    new THREE.Vector2(rInner * 0.84, 0),
    new THREE.Vector2(rInner * 0.94, hw * 0.72),
    new THREE.Vector2(rInner * 1.02, hw * 0.90)
  ];
  const barrelGeo = new THREE.LatheGeometry(new THREE.SplineCurve(barrelCtrl).getPoints(14), 36);
  barrelGeo.rotateX(Math.PI / 2);
  barrelGeo.computeVertexNormals();
  wheelGroup.add(new THREE.Mesh(barrelGeo, rimMat));

  // Tire sidewall performance ring (Pirelli Red/Gold for F1 or polished rim lip)
  const ringMat = new THREE.MeshBasicMaterial({
    color: isF1 ? 0xef4444 : rimColor,
    side: THREE.DoubleSide
  });
  for (const zSide of [-hw * 0.92, hw * 0.92]) {
    const sidewallRing = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.66, radius * (isF1 ? 0.76 : 0.70), 36),
      ringMat
    );
    sidewallRing.position.z = zSide;
    wheelGroup.add(sidewallRing);
  }

  // 3. Cross-Drilled Brake Rotor + Glowing Heated Carbon-Ceramic Ring + Sculpted Brembo Caliper
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.49, radius * 0.49, width * 0.45, 32),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 })
  );
  rotor.rotation.x = Math.PI / 2;
  wheelGroup.add(rotor);

  const brakeGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff3b1f,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide
  });
  const brakeGlowGroup = new THREE.Group();
  for (const zSide of [-hw * 0.78, hw * 0.78]) {
    const glowRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.26, radius * 0.48, 32), brakeGlowMat);
    glowRing.position.z = zSide;
    brakeGlowGroup.add(glowRing);
  }
  wheelGroup.add(brakeGlowGroup);

  const caliper = new THREE.Mesh(
    new THREE.CapsuleGeometry(radius * 0.14, radius * 0.28, 8, 16),
    new THREE.MeshPhysicalMaterial({ color: caliperColor, roughness: 0.2, metalness: 0.45, clearcoat: 1.0 })
  );
  caliper.position.set(-radius * 0.32, radius * 0.16, 0);
  caliper.rotation.z = -0.35;
  wheelGroup.add(caliper);

  // 4. Smooth Sculpted 3D Concave Alloy Spokes + High-Res JDM Rim Texture Disc
  const spokeCount = Math.max(5, Math.min(10, spokes));
  const spokeGeo = new THREE.CapsuleGeometry(radius * 0.055, radius * 0.46, 8, 14);
  for (const zSign of [-1, 1]) {
    for (let i = 0; i < spokeCount; i += 1) {
      const angle = (i * Math.PI * 2) / spokeCount;
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.position.set(
        Math.cos(angle) * radius * 0.33,
        Math.sin(angle) * radius * 0.33,
        zSign * (hw * 0.64)
      );
      spoke.rotation.z = angle + Math.PI / 2;
      spoke.rotation.x = zSign * 0.12;
      wheelGroup.add(spoke);
    }
  }

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.19, radius * 0.19, width * 0.86, 24),
    new THREE.MeshPhysicalMaterial({ color: caliperColor, metalness: 0.8, roughness: 0.18, clearcoat: 1.0 })
  );
  hub.rotation.x = Math.PI / 2;
  wheelGroup.add(hub);

  const wheelTex = getThreeTexture(wheelTexUrl);
  if (wheelTex) {
    const discMat = new THREE.MeshBasicMaterial({
      map: wheelTex,
      transparent: true,
      alphaTest: 0.12,
      side: THREE.DoubleSide
    });
    for (const zSide of [-hw * 0.88, hw * 0.88]) {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.67, 36), discMat);
      disc.position.z = zSide;
      if (zSide < 0) disc.rotation.y = Math.PI;
      wheelGroup.add(disc);
    }
  }

  wheelGroup.userData.brakeGlowMat = brakeGlowMat;
  return wheelGroup;
}

export function animateCarRig(rig, {
  wheelSpin = 0,
  steerAngle = 0,
  accelPitch = 0,
  brakeDive = 0,
  bodyRoll = 0,
  rpmRatio = 0.25,
  boostActive = false,
  timeSec = 0
} = {}) {
  if (!rig) return;
  for (const w of rig.wheels || []) {
    w.rotation.z = -wheelSpin;
  }
  const clampedSteer = Math.max(-0.48, Math.min(0.48, Number(steerAngle) || 0));
  for (const pivot of rig.frontSteerPivots || []) {
    pivot.rotation.y = clampedSteer;
  }
  if (rig.chassisRig) {
    const targetPitch = (Number(accelPitch) || 0) - (Number(brakeDive) || 0);
    const targetRoll = Math.max(-0.18, Math.min(0.18, Number(bodyRoll) || 0));
    rig.chassisRig.rotation.z += (targetPitch - rig.chassisRig.rotation.z) * 0.22;
    rig.chassisRig.rotation.x += (targetRoll - rig.chassisRig.rotation.x) * 0.22;
    const vibeAmp = (0.045 + Math.min(1, Number(rpmRatio) || 0) * 0.11) * (boostActive ? 1.65 : 1.0);
    rig.chassisRig.position.y = Math.sin(timeSec * 52) * vibeAmp;
  }
  const glowOpacity = Math.max(0, Math.min(0.92, (Number(brakeDive) || 0) * 18));
  for (const mat of rig.brakeGlowMats || []) {
    mat.opacity = glowOpacity;
  }
}

export function createTrue3DCarModel(vehicleKey = 'hatchback', { paintHex = null, rimKey = 'factory' } = {}) {
  const mappedKey = RR_VEHICLE_TO_3D_KEY[vehicleKey] || vehicleKey;
  const spec = getTrueVehicleSpec(mappedKey);
  const mvAssets = RACER_VEHICLE_MULTIVIEW_ASSETS[mappedKey] || RACER_VEHICLE_MULTIVIEW_ASSETS.hatchback;
  const customRim = JDM_RIM_CATALOG.find((r) => r.key === rimKey && r.ortho);
  const resolvedWheelTexUrl = customRim?.ortho || mvAssets?.wheelOrtho || null;
  const group = new THREE.Group();
  const chassisRig = new THREE.Group();
  group.add(chassisRig);

  const wheels = [];
  const frontSteerPivots = [];
  const brakeGlowMats = [];

  const isCustomLivery = paintHex !== null && paintHex !== undefined;
  const bodyColor = isCustomLivery ? paintHex : spec.paint;
  const studioUVTex = getSmoothCarUVTexture(spec, bodyColor);
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: studioUVTex ? 0xffffff : bodyColor,
    map: studioUVTex || null,
    metalness: 0.62,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
    envMapIntensity: 1.85
  });
  const solidPaintMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    metalness: 0.72,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
    envMapIntensity: 1.85
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x050c18,
    metalness: 0.94,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.2
  });
  const carbonMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b111e,
    metalness: 0.55,
    roughness: 0.24,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: spec.accent,
    metalness: 0.65,
    roughness: 0.18,
    clearcoat: 1.0,
    emissive: spec.accent,
    emissiveIntensity: 0.14
  });

  // 1. Smooth Bicubic Spline-Lofted 3D Automotive Body Shell + Flush Tinted Glass Greenhouse
  const smoothBodyGroup = buildSmoothLoftedCarBody(spec, paintMat, glassMat, carbonMat);
  chassisRig.add(smoothBodyGroup);

  // 2. Smooth Teardrop Aerodynamic Side Mirrors or F1 Open-Wheel Cockpit Hardware
  if (spec.kit !== 'f1Monaco') {
    const mirrorPodGeo = new THREE.SphereGeometry(1.15, 20, 16);
    mirrorPodGeo.scale(1.35, 0.68, 1.05);
    const stalkGeo = new THREE.CapsuleGeometry(0.24, 1.2, 6, 12);
    for (const side of [-1, 1]) {
      const mirrorPod = new THREE.Mesh(mirrorPodGeo, solidPaintMat);
      mirrorPod.position.set(7.8, 10.6, side * (spec.bodyWidth * 0.53));
      const stalk = new THREE.Mesh(stalkGeo, carbonMat);
      stalk.position.set(8.0, 10.1, side * (spec.bodyWidth * 0.47));
      stalk.rotation.x = side * 0.55;
      chassisRig.add(mirrorPod, stalk);
    }
  } else {
    const cockpitTub = new THREE.Mesh(new THREE.CapsuleGeometry(2.8, 6.5, 12, 24), carbonMat);
    cockpitTub.rotation.z = Math.PI / 2;
    cockpitTub.position.set(1.5, 9.4, 0);
    chassisRig.add(cockpitTub);

    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(2.3, 24, 24),
      new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.12, clearcoat: 1.0 })
    );
    helmet.position.set(1.2, 10.9, 0);
    chassisRig.add(helmet);

    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.42, 14, 28, Math.PI), carbonMat);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.rotation.z = -Math.PI / 2;
    haloRing.position.set(1.5, 11.4, 0);
    chassisRig.add(haloRing);
    const haloPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 3.2, 14), carbonMat);
    haloPillar.position.set(5.8, 10.0, 0);
    haloPillar.rotation.z = -0.35;
    chassisRig.add(haloPillar);

    const fWing = createSmoothAirfoilWing(22.4, 4.8, 0.65, carbonMat);
    fWing.position.set(25.2, 2.5, 0);
    chassisRig.add(fWing);

    for (const wx of spec.wheelX) {
      const susp = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 22.0, 12), carbonMat);
      susp.rotation.x = Math.PI / 2;
      susp.position.set(wx, 5.2, 0);
      chassisRig.add(susp);
    }
  }

  // 3. Smooth Contoured Carbon Front Lip Splitter, Side Skirt Blades & Rear Diffuser
  const frontLip = createSmoothAirfoilWing(spec.fenderWidth * 0.92, 3.6, 0.52, carbonMat);
  frontLip.position.set(22.6, 2.55, 0);
  chassisRig.add(frontLip);

  const skirtGeo = new THREE.CapsuleGeometry(0.42, 17.5, 8, 16);
  skirtGeo.rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(skirtGeo, carbonMat);
    skirt.position.set(0.2, 2.65, side * (spec.fenderWidth * 0.46));
    chassisRig.add(skirt);
  }

  // Dual Beveled Titanium Exhaust Tips with Dark Inner Bore
  const exhaustMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.12, clearcoat: 1.0 });
  const boreMat = new THREE.MeshBasicMaterial({ color: 0x050811 });
  for (const zOff of [-4.4, 4.4]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.95, 2.8, 24), exhaustMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(-23.4, 3.3, zOff);
    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.72, 20), boreMat);
    bore.rotation.y = -Math.PI / 2;
    bore.position.set(-24.82, 3.3, zOff);
    chassisRig.add(pipe, bore);
  }

  // 4. Smooth Sculpted Projector LED Headlights & Iconic JDM Quad-Ring / Lightbar Taillights
  const headMat = new THREE.MeshBasicMaterial({ color: 0xf0f9ff });
  const drlMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1e42 });
  const amberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

  if (spec.kit !== 'f1Monaco') {
    const hlLensGeo = new THREE.SphereGeometry(1.15, 20, 16);
    hlLensGeo.scale(0.55, 0.62, 1.45);
    const drlTubeGeo = new THREE.CapsuleGeometry(0.18, 2.6, 8, 14);
    drlTubeGeo.rotateX(Math.PI / 2);

    for (const side of [-1, 1]) {
      const zPos = side * (spec.bodyWidth * 0.34);
      const hl = new THREE.Mesh(hlLensGeo, headMat);
      hl.position.set(22.4, 6.4, zPos);
      const drl = new THREE.Mesh(drlTubeGeo, drlMat);
      drl.position.set(22.65, 5.75, zPos);
      chassisRig.add(hl, drl);

      // Iconic Quad-Ring Round Skyline / Exotic Taillights or Smooth Capsule Taillight Cluster
      if (spec.kit === 'gtrWidebody' || spec.kit === 'gt3Exotic') {
        for (const ringOff of [0, side * -2.1]) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.24, 14, 28), tailMat);
          ring.rotation.y = Math.PI / 2;
          ring.position.set(-22.85, 7.5, zPos + ringOff);
          chassisRig.add(ring);
        }
      } else {
        const tlCap = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 2.2, 10, 16), tailMat);
        tlCap.rotation.x = Math.PI / 2;
        tlCap.position.set(-22.6, 7.4, zPos);
        const turnSignal = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 14), amberMat);
        turnSignal.position.set(-22.7, 7.4, zPos + side * 1.3);
        chassisRig.add(tlCap, turnSignal);
      }
    }

    const centerTailStrip = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.24, spec.bodyWidth * 0.68, 8, 16),
      tailMat
    );
    centerTailStrip.rotation.x = Math.PI / 2;
    centerTailStrip.position.set(-22.9, 7.8, 0);
    chassisRig.add(centerTailStrip);
  } else {
    const fiaLight = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.0, 8, 14), tailMat);
    fiaLight.position.set(-23.8, 4.5, 0);
    chassisRig.add(fiaLight);
  }

  // 5. Smooth Contoured 3D Airfoil Spoilers, Rally Wings & Roof Hardware
  if (spec.kit === 'gtrWidebody' || spec.kit === 'gt3Exotic' || spec.kit === 'driftCoupe' || spec.kit === 'f1Monaco') {
    const wingY = spec.kit === 'f1Monaco' ? 12.0 : 12.2;
    const wingX = spec.kit === 'f1Monaco' ? -21.8 : -20.8;
    const wingW = spec.kit === 'f1Monaco' ? 17.6 : spec.bodyWidth * 0.96;
    const wingBlade = createSmoothAirfoilWing(wingW, 4.0, 0.68, spec.kit === 'gtrWidebody' ? solidPaintMat : carbonMat);
    wingBlade.position.set(wingX, wingY, 0);
    wingBlade.rotation.z = 0.14;
    chassisRig.add(wingBlade);

    const strutGeo = new THREE.CapsuleGeometry(0.32, 2.8, 8, 14);
    const endplateGeo = createSmoothAirfoilWing(0.45, 4.6, 2.2, solidPaintMat).geometry;
    for (const side of [-1, 1]) {
      const strut = new THREE.Mesh(strutGeo, carbonMat);
      strut.position.set(wingX + 0.4, wingY - 1.5, side * (wingW * 0.34));
      strut.rotation.z = -0.18;
      const plate = new THREE.Mesh(endplateGeo, solidPaintMat);
      plate.position.set(wingX, wingY - 0.2, side * (wingW * 0.5));
      chassisRig.add(strut, plate);
    }
  } else if (spec.kit === 'typeR') {
    const roofWing = createSmoothAirfoilWing(spec.bodyWidth * 0.86, 3.2, 0.58, accentMat);
    roofWing.position.set(-18.6, 15.9, 0);
    roofWing.rotation.z = 0.16;
    chassisRig.add(roofWing);
  } else if (spec.kit === 'wrcRally') {
    const boxWing = createSmoothAirfoilWing(spec.bodyWidth * 0.94, 3.4, 0.62, solidPaintMat);
    boxWing.position.set(-20.8, 12.6, 0);
    const scoop = createSmoothAirfoilWing(5.4, 4.2, 0.95, solidPaintMat);
    scoop.position.set(13.8, 9.5, 0);
    chassisRig.add(boxWing, scoop);
  } else if (spec.kit === 'vipTaxi') {
    const taxiSign = createSmoothAirfoilWing(6.8, 3.4, 1.4, accentMat);
    taxiSign.position.set(-1.0, 15.8, 0);
    chassisRig.add(taxiSign);
  } else if (spec.kit === 'bajaTrophy' || spec.kit === 'raptorPickup' || spec.kit === 'overland4x4') {
    const lightBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, spec.bodyWidth * 0.72, 10, 16), accentMat);
    lightBar.rotation.x = Math.PI / 2;
    lightBar.position.set(8.2, 18.4, 0);
    chassisRig.add(lightBar);
  } else if (spec.kit === 'duallyWrecker') {
    const beacon = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, spec.bodyWidth * 0.72, 10, 16), accentMat);
    beacon.rotation.x = Math.PI / 2;
    beacon.position.set(2.0, 18.6, 0);
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.05, 16, 18), carbonMat);
    boom.position.set(-14.5, 14.0, 0);
    boom.rotation.z = 0.65;
    chassisRig.add(beacon, boom);
  }

  // 6. Mount 4 Smooth Lathe-Turned Articulated 3D Wheels (Front Steering Knuckles + 4-Wheel Spin + Brake Glow)
  const zWheelOffset = spec.fenderWidth * 0.48;
  const isF1 = spec.kit === 'f1Monaco';

  spec.wheelX.forEach((wx, axleIdx) => {
    const isFrontAxle = axleIdx === 1 || wx > 0;
    for (const side of [-1, 1]) {
      const wheel = createTrue3DWheel(
        spec.wheelRadius,
        spec.wheelWidth,
        spec.rimColor,
        spec.caliper,
        spec.spokes,
        isF1,
        resolvedWheelTexUrl
      );
      if (wheel.userData.brakeGlowMat) {
        brakeGlowMats.push(wheel.userData.brakeGlowMat);
      }
      if (isFrontAxle) {
        const steerPivot = new THREE.Group();
        steerPivot.position.set(wx, spec.wheelRadius, side * zWheelOffset);
        steerPivot.add(wheel);
        group.add(steerPivot);
        frontSteerPivots.push(steerPivot);
      } else {
        wheel.position.set(wx, spec.wheelRadius, side * zWheelOffset);
        group.add(wheel);
      }
      wheels.push(wheel);
    }
  });

  const rig = {
    group,
    chassisRig,
    wheels,
    frontSteerPivots,
    brakeGlowMats,
    spec
  };

  return { group, wheels, frontSteerPivots, chassisRig, brakeGlowMats, spec, rig };
}

// ============================================================================
// 1. SUNSET CIRCUIT / F1 MONACO REGIONAL AREA TRACK MAP WITH TELEMETRY
// ============================================================================
const CIRCUIT_WAYPOINTS = {
  track: [
    [0.14, 0.72], [0.24, 0.82], [0.46, 0.84], [0.72, 0.78],
    [0.86, 0.62], [0.84, 0.36], [0.68, 0.22], [0.48, 0.28],
    [0.36, 0.44], [0.22, 0.34], [0.12, 0.48]
  ],
  barangay: [
    [0.12, 0.68], [0.28, 0.84], [0.54, 0.82], [0.78, 0.74],
    [0.88, 0.52], [0.76, 0.26], [0.52, 0.20], [0.38, 0.36],
    [0.24, 0.26], [0.14, 0.44]
  ],
  port: [
    [0.14, 0.76], [0.36, 0.86], [0.66, 0.84], [0.88, 0.68],
    [0.86, 0.38], [0.68, 0.20], [0.42, 0.24], [0.28, 0.42],
    [0.14, 0.48]
  ],
  mountain: [
    [0.12, 0.76], [0.26, 0.86], [0.48, 0.74], [0.68, 0.86],
    [0.88, 0.68], [0.82, 0.42], [0.64, 0.22], [0.44, 0.34],
    [0.28, 0.20], [0.14, 0.44]
  ],
  farm: [
    [0.15, 0.72], [0.34, 0.84], [0.62, 0.82], [0.84, 0.66],
    [0.82, 0.34], [0.58, 0.22], [0.34, 0.30], [0.16, 0.46]
  ]
};

function sampleClosedSpline2D(points, t) {
  const n = points.length;
  const u = ((t % 1) + 1) % 1;
  const f = u * n;
  const i1 = Math.floor(f) % n;
  const i0 = (i1 - 1 + n) % n;
  const i2 = (i1 + 1) % n;
  const i3 = (i1 + 2) % n;
  const s = f - Math.floor(f);
  const s2 = s * s;
  const s3 = s2 * s;

  const p0 = points[i0];
  const p1 = points[i1];
  const p2 = points[i2];
  const p3 = points[i3];

  const x = 0.5 * (
    (2 * p1[0]) +
    (-p0[0] + p2[0]) * s +
    (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * s2 +
    (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * s3
  );
  const y = 0.5 * (
    (2 * p1[1]) +
    (-p0[1] + p2[1]) * s +
    (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * s2 +
    (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * s3
  );
  return [x, y];
}

export function drawAreaTrackMapCanvas(canvasEl, {
  routeKey = 'track',
  routeLabel = '365 Grand Prix Circuit',
  stageName = 'Metro Manila',
  playerProgress = 0,
  standings = [],
  compact = false
} = {}) {
  if (!canvasEl) return;
  const ctx = canvasEl.getContext('2d');
  if (!ctx) return;
  const W = canvasEl.width;
  const H = canvasEl.height;
  const waypoints = CIRCUIT_WAYPOINTS[routeKey] || CIRCUIT_WAYPOINTS.track;

  ctx.clearRect(0, 0, W, H);

  // 1. Sunset Circuit / F1 Monaco Obsidian Telemetry Map Backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#090d18');
  bg.addColorStop(0.55, '#11192c');
  bg.addColorStop(1, '#1a1025');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Harbor coastal water contour
  ctx.fillStyle = 'rgba(14, 116, 144, 0.24)';
  ctx.beginPath();
  ctx.moveTo(W * 0.64, 0);
  ctx.bezierCurveTo(W * 0.58, H * 0.35, W * 0.75, H * 0.65, W * 0.56, H);
  ctx.lineTo(W, H);
  ctx.lineTo(W, 0);
  ctx.closePath();
  ctx.fill();

  // Telemetry micro-grid lines
  ctx.strokeStyle = 'rgba(255, 107, 53, 0.08)';
  ctx.lineWidth = 1;
  const gridStep = compact ? 22 : 30;
  for (let gx = gridStep; gx < W; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = gridStep; gy < H; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // City district blocks around the circuit
  if (!compact) {
    ctx.fillStyle = 'rgba(30, 41, 59, 0.52)';
    const blocks = [
      [0.18, 0.12, 0.14, 0.10], [0.42, 0.42, 0.18, 0.16],
      [0.62, 0.44, 0.14, 0.14], [0.22, 0.52, 0.13, 0.14],
      [0.46, 0.64, 0.16, 0.10], [0.76, 0.12, 0.15, 0.12]
    ];
    for (const [bx, by, bw, bh] of blocks) {
      ctx.fillRect(bx * W, by * H, bw * W, bh * H);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.strokeRect(bx * W, by * H, bw * W, bh * H);
    }
  }

  // 2. Winding Track Spline with Sunset Circuit Coral/Cyan Halo
  const steps = 140;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.strokeStyle = 'rgba(255, 107, 53, 0.28)';
  ctx.lineWidth = compact ? 11 : 18;
  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const [nx, ny] = sampleClosedSpline2D(waypoints, i / steps);
    const px = nx * W;
    const py = ny * H;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  // Dark asphalt track core
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = compact ? 6.5 : 11;
  ctx.stroke();

  // Center telemetry racing line
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
  ctx.lineWidth = compact ? 2.2 : 3.0;
  ctx.stroke();

  // Highlighted DRS / NITRO STRAIGHT ZONE (u = 0.14 .. 0.30)
  ctx.strokeStyle = '#ff6b35';
  ctx.lineWidth = compact ? 3.2 : 5.2;
  ctx.beginPath();
  for (let i = Math.floor(steps * 0.14); i <= Math.floor(steps * 0.30); i += 1) {
    const [nx, ny] = sampleClosedSpline2D(waypoints, i / steps);
    if (i === Math.floor(steps * 0.14)) ctx.moveTo(nx * W, ny * H);
    else ctx.lineTo(nx * W, ny * H);
  }
  ctx.stroke();

  // Driven progress segment
  const prog = Math.max(0.02, Math.min(1, Number(playerProgress) || 0));
  const progSteps = Math.max(2, Math.round(steps * prog));
  ctx.strokeStyle = '#35e58a';
  ctx.lineWidth = compact ? 3.2 : 4.8;
  ctx.beginPath();
  for (let i = 0; i <= progSteps; i += 1) {
    const [nx, ny] = sampleClosedSpline2D(waypoints, i / steps);
    if (i === 0) ctx.moveTo(nx * W, ny * H);
    else ctx.lineTo(nx * W, ny * H);
  }
  ctx.stroke();

  // 3. F1 Monaco Corner Markers (T1..T5) & Sector Split Checkpoints
  if (!compact) {
    const corners = [
      { u: 0.10, code: 'T1' },
      { u: 0.26, code: 'DRS' },
      { u: 0.45, code: 'T2' },
      { u: 0.62, code: 'T3' },
      { u: 0.82, code: 'T4' }
    ];
    for (const c of corners) {
      const [nx, ny] = sampleClosedSpline2D(waypoints, c.u);
      const cx = nx * W;
      const cy = ny * H;
      ctx.fillStyle = c.code === 'DRS' ? '#ff6b35' : '#1e293b';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.code === 'DRS' ? '#fef08a' : '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 7.5px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(c.code, cx, cy + 2.8);
    }

    const sectors = [
      { u: 0.0, label: '🏁 START / FINISH', color: '#facc15' },
      { u: 0.33, label: 'SECTOR 1', color: '#38bdf8' },
      { u: 0.66, label: 'SECTOR 2', color: '#ff6b35' }
    ];
    for (const sec of sectors) {
      const [nx, ny] = sampleClosedSpline2D(waypoints, sec.u);
      const sx = nx * W;
      const sy = ny * H;
      ctx.fillStyle = sec.color;
      ctx.beginPath();
      ctx.arc(sx, sy, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(9, 13, 24, 0.92)';
      ctx.fillRect(sx - 40, sy - 23, 80, 13);
      ctx.strokeStyle = sec.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(sx - 40, sy - 23, 80, 13);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 8px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(sec.label, sx, sy - 13.5);
    }
  } else {
    const [sx, sy] = sampleClosedSpline2D(waypoints, 0);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(sx * W, sy * H, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Live Racer Dots on the Circuit Spline (Rivals + ★ YOU)
  const racers = standings && standings.length
    ? standings
    : [{ id: 'player_you', shortName: 'YOU', isPlayer: true, color: '#38bdf8', progressRatio: prog }];

  for (let i = racers.length - 1; i >= 0; i -= 1) {
    const r = racers[i];
    const ru = r.progressRatio !== undefined
      ? r.progressRatio
      : r.isPlayer
        ? prog
        : Math.max(0.01, Math.min(0.99, prog + (0.04 * (2 - i))));
    const [nx, ny] = sampleClosedSpline2D(waypoints, ru);
    const rx = nx * W;
    const ry = ny * H;

    ctx.save();
    ctx.fillStyle = r.isPlayer ? '#35e58a' : (r.color || '#f59e0b');
    ctx.beginPath();
    ctx.arc(rx, ry, r.isPlayer ? (compact ? 5.5 : 7.5) : (compact ? 3.8 : 5.2), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = r.isPlayer ? 2 : 1.2;
    ctx.stroke();

    if (r.isPlayer && !compact) {
      ctx.fillStyle = '#090d18';
      ctx.fillRect(rx - 22, ry + 8, 44, 13);
      ctx.strokeStyle = '#35e58a';
      ctx.strokeRect(rx - 22, ry + 8, 44, 13);
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 8.5px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('★ YOU', rx, ry + 17.5);
    }
    ctx.restore();
  }

  // 5. F1 Monaco / Sunset Circuit Telemetry Overlay in top-left & top-right
  if (!compact) {
    ctx.fillStyle = 'rgba(9, 13, 24, 0.90)';
    ctx.fillRect(8, 8, 206, 34);
    ctx.strokeStyle = 'rgba(255, 107, 53, 0.55)';
    ctx.strokeRect(8, 8, 206, 34);
    ctx.fillStyle = '#ff6b35';
    ctx.font = '900 8.5px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`🗺️ GRAND PRIX TELEMETRY · ${String(stageName).toUpperCase()}`, 14, 21);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 10px Arial';
    ctx.fillText(routeLabel, 14, 35);

    ctx.fillStyle = 'rgba(9, 13, 24, 0.90)';
    ctx.fillRect(W - 144, 8, 136, 26);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.strokeRect(W - 144, 8, 136, 26);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 8.5px Arial';
    ctx.textAlign = 'right';
    ctx.fillText('🌡️ 34°C TARMAC · 98% GRIP', W - 14, 24);
  }
}

// ============================================================================
// 2. SUNSET CIRCUIT / VELOCITY RUSH 3D SHOWROOM GARAGE TURNTABLE
// ============================================================================
let lobbyState = null;

export function stopLobby3dGarage() {
  if (lobbyState?.rafId) {
    cancelAnimationFrame(lobbyState.rafId);
  }
  if (lobbyState?.controls) {
    try { lobbyState.controls.dispose(); } catch {}
  }
  if (lobbyState?.pmremTex) {
    try { lobbyState.pmremTex.dispose(); } catch {}
  }
  if (lobbyState?.renderer) {
    try { lobbyState.renderer.dispose(); } catch {}
  }
  if (lobbyState?.hostEl) {
    lobbyState.hostEl.innerHTML = '';
  }
  lobbyState = null;
}

export function mountLobby3dGarage(hostEl, vehicleKey = 'hatchback', liveryKey = 'factory', camPresetKey = 'front34', rimKey = 'factory') {
  if (!hostEl) return;
  const asset3dKey = RR_VEHICLE_TO_3D_KEY[vehicleKey] || 'hatchback';
  const liveryObj = SHOWROOM_LIVERIES.find((l) => l.key === liveryKey) || SHOWROOM_LIVERIES[0];
  const camPreset = SHOWROOM_CAM_PRESETS[camPresetKey] || SHOWROOM_CAM_PRESETS.front34;

  if (lobbyState && lobbyState.hostEl === hostEl) {
    if (lobbyState.vehicleKey !== asset3dKey || lobbyState.liveryKey !== liveryObj.key || lobbyState.rimKey !== rimKey) {
      lobbyState.vehicleKey = asset3dKey;
      lobbyState.liveryKey = liveryObj.key;
      lobbyState.rimKey = rimKey;
      if (lobbyState.carGroup) {
        lobbyState.turntable.remove(lobbyState.carGroup);
      }
      const built = createTrue3DCarModel(asset3dKey, { paintHex: liveryObj.hex, rimKey });
      lobbyState.carGroup = built.group;
      lobbyState.wheels = built.wheels;
      lobbyState.rig = built.rig;
      lobbyState.turntable.add(built.group);
      try {
        gsap.fromTo(
          built.rig.chassisRig.position,
          { y: 2.6 },
          { y: 0, duration: 0.55, ease: 'bounce.out' }
        );
      } catch {}
    }
    if (lobbyState.camPresetKey !== camPresetKey) {
      lobbyState.camPresetKey = camPresetKey;
      try {
        gsap.to(lobbyState.camera.position, {
          x: camPreset.pos[0],
          y: camPreset.pos[1],
          z: camPreset.pos[2],
          duration: 0.72,
          ease: 'power3.out'
        });
        if (lobbyState.controls) {
          gsap.to(lobbyState.controls.target, {
            x: camPreset.look[0],
            y: camPreset.look[1],
            z: camPreset.look[2],
            duration: 0.72,
            ease: 'power3.out'
          });
        }
      } catch {
        lobbyState.camera.position.set(...camPreset.pos);
        lobbyState.camera.lookAt(...camPreset.look);
      }
    }
    return;
  }

  stopLobby3dGarage();

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return;
  }

  const width = Math.max(300, hostEl.clientWidth || 520);
  const height = Math.max(210, hostEl.clientHeight || 260);
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.domElement.className = 'rrLobby3dCanvas';
  hostEl.innerHTML = '';
  hostEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  // Official Three.js RoomEnvironment Image-Based Lighting (IBL) for Automotive Clearcoat Reflections
  let pmremTex = null;
  try {
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    pmremTex = envTarget.texture;
    scene.environment = pmremTex;
    pmremGenerator.dispose();
  } catch {}

  const camera = new THREE.PerspectiveCamera(34, width / height, 1, 800);
  camera.position.set(...camPreset.pos);
  camera.lookAt(...camPreset.look);

  // Official Three.js OrbitControls with Damping & Studio Auto-Rotate
  let controls = null;
  try {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...camPreset.look);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 34;
    controls.maxDistance = 120;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.45;
  } catch {}

  // Sunset Circuit + Luxury Supercar Studio Lighting
  scene.add(new THREE.AmbientLight(0xe0f2fe, 1.35));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.35);
  keyLight.position.set(45, 78, 55);
  keyLight.castShadow = true;
  scene.add(keyLight);

  const cyanRim = new THREE.PointLight(0x38bdf8, 2.8, 170);
  cyanRim.position.set(-50, 28, -42);
  scene.add(cyanRim);

  const sunsetRim = new THREE.PointLight(0xff6b35, 2.6, 170);
  sunsetRim.position.set(48, 24, -40);
  scene.add(sunsetRim);

  const turntable = new THREE.Group();
  scene.add(turntable);

  // Obsidian Carbon Showroom Plinth + Dual Sunset/Cyan Neon Rings
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(31.5, 33.8, 2.4, 56),
    new THREE.MeshStandardMaterial({ color: 0x090d18, roughness: 0.14, metalness: 0.86 })
  );
  plinth.position.y = -1.2;
  plinth.receiveShadow = true;
  turntable.add(plinth);

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(30.4, 31.5, 64),
    new THREE.MeshBasicMaterial({ color: 0xff6b35, side: THREE.DoubleSide })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.06;
  turntable.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(27.2, 27.9, 64),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.07;
  turntable.add(innerRing);

  const built = createTrue3DCarModel(asset3dKey, { paintHex: liveryObj.hex, rimKey });
  turntable.add(built.group);

  let wheelSpinAngle = 0;
  const startMs = performance.now();

  const animate = () => {
    if (!document.body.contains(hostEl)) {
      stopLobby3dGarage();
      return;
    }
    const w = Math.max(280, hostEl.clientWidth || width);
    const h = Math.max(190, hostEl.clientHeight || height);
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    if (controls) {
      controls.update();
    } else {
      turntable.rotation.y += 0.0065;
    }
    const timeSec = (performance.now() - startMs) * 0.001;
    wheelSpinAngle += 0.036;
    const demoSteer = Math.sin(timeSec * 1.45) * 0.28;
    const demoPitch = Math.sin(timeSec * 2.1) * 0.012;
    animateCarRig(lobbyState?.rig, {
      wheelSpin: wheelSpinAngle,
      steerAngle: demoSteer,
      accelPitch: demoPitch,
      brakeDive: 0,
      bodyRoll: Math.cos(timeSec * 1.45) * 0.015,
      rpmRatio: 0.35,
      boostActive: false,
      timeSec
    });
    renderer.render(scene, camera);
    if (lobbyState) {
      lobbyState.rafId = requestAnimationFrame(animate);
    }
  };

  lobbyState = {
    hostEl,
    renderer,
    pmremTex,
    controls,
    scene,
    camera,
    turntable,
    carGroup: built.group,
    wheels: built.wheels,
    rig: built.rig,
    vehicleKey: asset3dKey,
    liveryKey: liveryObj.key,
    rimKey,
    camPresetKey,
    rafId: requestAnimationFrame(animate)
  };
}

// ============================================================================
// 3. REAL 3D CIRCUIT TRACK RACE ENGINE WITH TRUE SCULPTED 3D VEHICLES
// ============================================================================
let circuit3dState = null;

function buildCircuitCurve3D(routeKey = 'track') {
  const pts2d = CIRCUIT_WAYPOINTS[routeKey] || CIRCUIT_WAYPOINTS.track;
  const scaleX = 1550;
  const scaleZ = 1150;
  const pts3d = pts2d.map(([nx, nz], idx) => {
    const x = (nx - 0.5) * scaleX;
    const z = (nz - 0.5) * scaleZ;
    const y = routeKey === 'mountain'
      ? Math.sin(idx * 1.3) * 18
      : Math.sin(idx * 1.1) * 6;
    return new THREE.Vector3(x, y, z);
  });
  return new THREE.CatmullRomCurve3(pts3d, true, 'catmullrom', 0.5);
}

function createBoostFlameMesh() {
  const group = new THREE.Group();
  const coneGeo = new THREE.ConeGeometry(2.2, 12, 10);
  coneGeo.rotateZ(-Math.PI / 2);
  const outerMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
  const innerMat = new THREE.MeshBasicMaterial({ color: 0x6dff9f, transparent: true, opacity: 0.95 });

  for (const zOff of [-4.6, 4.6]) {
    const outer = new THREE.Mesh(coneGeo, outerMat);
    outer.position.set(-28, 3.6, zOff);
    const inner = new THREE.Mesh(coneGeo, innerMat);
    inner.scale.set(0.6, 0.6, 0.7);
    inner.position.set(-26, 3.6, zOff);
    group.add(outer, inner);
  }
  group.visible = false;
  return group;
}

export function ensure3dCircuitRaceMounted(hostEl, game, selectedVehicleKey, liveryKey = 'factory', rimKey = 'factory') {
  if (!hostEl || !game) return null;
  let wrap = hostEl.querySelector('.rrCircuit3dViewport');
  if (game.raceMode !== 'circuit3d') {
    if (wrap) wrap.hidden = true;
    return null;
  }

  if (!wrap) {
    wrap = document.createElement('div');
    wrap.className = 'rrCircuit3dViewport';
    wrap.innerHTML = `
      <canvas class="rrCircuit3dWebgl"></canvas>
      <div class="rrCircuit3dMinimapCard">
        <canvas class="rrCircuit3dMinimap" width="136" height="92"></canvas>
      </div>
      <div class="rrCircuit3dLabels" data-rr-3d-labels></div>
    `;
    hostEl.appendChild(wrap);
  }
  wrap.hidden = false;

  const routeKey = game.routeKey || 'track';
  const car3dKey = RR_VEHICLE_TO_3D_KEY[selectedVehicleKey] || 'hatchback';
  const liveryObj = SHOWROOM_LIVERIES.find((l) => l.key === liveryKey) || SHOWROOM_LIVERIES[0];
  const resolvedRimKey = rimKey || game.selectedRimKey || 'factory';
  const stateKey = `${routeKey}_${car3dKey}_${liveryObj.key}_${resolvedRimKey}_${(game.liveRivals || []).map((r) => r.id).join('_')}`;

  if (circuit3dState && circuit3dState.wrap === wrap && circuit3dState.stateKey === stateKey) {
    return circuit3dState;
  }

  if (circuit3dState?.pmremTex) {
    try { circuit3dState.pmremTex.dispose(); } catch {}
  }
  if (circuit3dState?.renderer) {
    try { circuit3dState.renderer.dispose(); } catch {}
  }

  const canvasEl = wrap.querySelector('.rrCircuit3dWebgl');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  const width = Math.max(320, hostEl.clientWidth || 420);
  const height = Math.max(240, hostEl.clientHeight || 340);
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1526);
  scene.fog = new THREE.FogExp2(0x131d36, 0.00095);

  let pmremTex = null;
  try {
    const pmremGen = new THREE.PMREMGenerator(renderer);
    pmremGen.compileEquirectangularShader();
    const envTarget = pmremGen.fromScene(new RoomEnvironment(), 0.04);
    pmremTex = envTarget.texture;
    scene.environment = pmremTex;
    pmremGen.dispose();
  } catch {}

  const camera = new THREE.PerspectiveCamera(48, width / height, 2, 1800);

  // Golden-Hour Sunset Circuit + Stadium Lighting
  scene.add(new THREE.AmbientLight(0xe0f2fe, 1.45));
  const sun = new THREE.DirectionalLight(0xfde047, 2.25);
  sun.position.set(220, 380, 180);
  sun.castShadow = true;
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(4200, 4200),
    new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.92, metalness: 0.05 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -12;
  scene.add(ground);

  const curve = buildCircuitCurve3D(routeKey);
  const segments = 320;
  const roadHalfWidth = 34;

  const roadPositions = [];
  const roadIndices = [];
  const curbPositions = [];
  const curbColors = [];
  const curbIndices = [];

  const upVec = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= segments; i += 1) {
    const u = i / segments;
    const pt = curve.getPointAt(u);
    const tan = curve.getTangentAt(u).normalize();
    const right = new THREE.Vector3().crossVectors(tan, upVec).normalize();

    const leftEdge = pt.clone().addScaledVector(right, -roadHalfWidth);
    const rightEdge = pt.clone().addScaledVector(right, roadHalfWidth);
    roadPositions.push(leftEdge.x, leftEdge.y, leftEdge.z, rightEdge.x, rightEdge.y, rightEdge.z);

    if (i < segments) {
      const base = i * 2;
      roadIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }

    const leftOuter = pt.clone().addScaledVector(right, -(roadHalfWidth + 4.2));
    const rightOuter = pt.clone().addScaledVector(right, roadHalfWidth + 4.2);
    const isRed = i % 2 === 0;
    const cR = isRed ? 0.96 : 0.98;
    const cG = isRed ? 0.32 : 0.98;
    const cB = isRed ? 0.18 : 0.99;

    const cBase = curbPositions.length / 3;
    curbPositions.push(
      leftOuter.x, leftOuter.y + 0.25, leftOuter.z,
      leftEdge.x, leftEdge.y + 0.25, leftEdge.z,
      rightEdge.x, rightEdge.y + 0.25, rightEdge.z,
      rightOuter.x, rightOuter.y + 0.25, rightOuter.z
    );
    for (let k = 0; k < 4; k += 1) curbColors.push(cR, cG, cB);

    if (i < segments) {
      curbIndices.push(
        cBase, cBase + 1, cBase + 4, cBase + 1, cBase + 5, cBase + 4,
        cBase + 2, cBase + 3, cBase + 6, cBase + 3, cBase + 7, cBase + 6
      );
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeo.setIndex(roadIndices);
  roadGeo.computeVertexNormals();
  const roadMesh = new THREE.Mesh(
    roadGeo,
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.15, side: THREE.DoubleSide })
  );
  scene.add(roadMesh);

  const curbGeo = new THREE.BufferGeometry();
  curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPositions, 3));
  curbGeo.setAttribute('color', new THREE.Float32BufferAttribute(curbColors, 3));
  curbGeo.setIndex(curbIndices);
  curbGeo.computeVertexNormals();
  const curbMesh = new THREE.Mesh(
    curbGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide })
  );
  scene.add(curbMesh);

  // Start / Finish Overhead Gantry Arch + GLB Racing Kit Structures at u = 0
  const startPt = curve.getPointAt(0);
  const startTan = curve.getTangentAt(0).normalize();
  const gantryGroup = new THREE.Group();
  gantryGroup.position.copy(startPt);
  gantryGroup.rotation.y = Math.atan2(-startTan.z, startTan.x);
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xff6b35, metalness: 0.6, roughness: 0.25 });
  const pLeft = new THREE.Mesh(new THREE.BoxGeometry(3.5, 34, 3.5), pillarMat);
  pLeft.position.set(0, 17, -roadHalfWidth - 3);
  const pRight = new THREE.Mesh(new THREE.BoxGeometry(3.5, 34, 3.5), pillarMat);
  pRight.position.set(0, 17, roadHalfWidth + 3);
  const crossBar = new THREE.Mesh(
    new THREE.BoxGeometry(6, 7, roadHalfWidth * 2 + 10),
    new THREE.MeshStandardMaterial({ color: 0x090d18, emissive: 0xff6b35, emissiveIntensity: 0.45 })
  );
  crossBar.position.set(0, 32, 0);
  gantryGroup.add(pLeft, pRight, crossBar);
  loadNormalizedGLB(
    GLB_ASSET_URLS.overheadLights,
    new THREE.Vector3(10, 14, roadHalfWidth * 1.9),
    (glbLights) => {
      glbLights.position.set(0, 29, 0);
      gantryGroup.add(glbLights);
    }
  );
  scene.add(gantryGroup);

  for (let i = 0; i < 64; i += 1) {
    const u = i / 64;
    const pt = curve.getPointAt(u);
    const tan = curve.getTangentAt(u).normalize();
    const right = new THREE.Vector3().crossVectors(tan, upVec).normalize();
    const side = i % 2 === 0 ? 1 : -1;
    const dist = roadHalfWidth + 28 + (i % 3) * 18;
    const pos = pt.clone().addScaledVector(right, side * dist);
    const trackYaw = Math.atan2(-tan.z, tan.x);

    if (i % 8 === 0) {
      // Load real GLB Covered Grandstands & Pit Garages facing the track
      const glbUrl = i % 16 === 0 ? GLB_ASSET_URLS.grandStand : GLB_ASSET_URLS.pitsGarage;
      loadNormalizedGLB(
        glbUrl,
        new THREE.Vector3(48, 28, 32),
        (glbBldg) => {
          glbBldg.position.set(pos.x, pos.y + 10, pos.z);
          glbBldg.rotation.y = trackYaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
          scene.add(glbBldg);
        }
      );
    } else if (i % 4 === 0) {
      const bH = 55 + (i % 5) * 28;
      const bW = 28 + (i % 3) * 10;
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(bW, bH, bW),
        new THREE.MeshStandardMaterial({
          color: i % 8 === 0 ? 0x0f172a : 0x1e293b,
          roughness: 0.3,
          metalness: 0.6,
          emissive: i % 8 === 0 ? 0xff6b35 : 0x0369a1,
          emissiveIntensity: 0.22
        })
      );
      tower.position.set(pos.x, pos.y + bH / 2 - 6, pos.z);
      scene.add(tower);

      loadNormalizedGLB(
        i % 12 === 0 ? GLB_ASSET_URLS.skyscraperA : GLB_ASSET_URLS.skyscraperB,
        new THREE.Vector3(bW * 1.15, bH * 1.1, bW * 1.15),
        (glbTower) => {
          glbTower.position.set(pos.x, pos.y + bH / 2 - 4, pos.z);
          scene.add(glbTower);
        }
      );
    } else {
      const tree = create3DTree(1.1 + (i % 3) * 0.25);
      tree.position.set(pos.x, pos.y - 2, pos.z);
      scene.add(tree);
    }

    if (i % 2 === 0) {
      const light = create3DStreetlight();
      light.scale.setScalar(0.55);
      const lPos = pt.clone().addScaledVector(right, side * (roadHalfWidth + 7));
      light.position.copy(lPos);
      scene.add(light);
    }
  }

  // Create Player Multi-View UV + GLB Rigged 3D Car + Glowing "★ YOU" Underglow Ring + Boost Flames
  const playerBuilt = createTrue3DCarModel(car3dKey, { paintHex: liveryObj.hex, rimKey: resolvedRimKey });
  const playerGroup = playerBuilt.group;
  playerGroup.scale.setScalar(0.50);
  const playerRing = new THREE.Mesh(
    new THREE.RingGeometry(12.5, 14.8, 36),
    new THREE.MeshBasicMaterial({ color: 0x35e58a, side: THREE.DoubleSide })
  );
  playerRing.rotation.x = -Math.PI / 2;
  playerRing.position.y = 0.6;
  playerGroup.add(playerRing);
  const playerFlame = createBoostFlameMesh();
  playerGroup.add(playerFlame);
  scene.add(playerGroup);

  // Create 3 Live Rival Multi-View UV + GLB Rigged 3D Cars
  const rivalModels = ['greenCompact', 'race', 'superCoupe'];
  const rivalMeshes = (game.liveRivals || []).map((rival, idx) => {
    const rKey = RR_VEHICLE_TO_3D_KEY[rival.carKey] || rivalModels[idx % rivalModels.length];
    const rBuilt = createTrue3DCarModel(rKey);
    const rGroup = rBuilt.group;
    rGroup.scale.setScalar(0.46);
    const rFlame = createBoostFlameMesh();
    rGroup.add(rFlame);
    scene.add(rGroup);
    return {
      id: rival.id,
      shortName: rival.shortName,
      color: rival.color,
      group: rGroup,
      wheels: rBuilt.wheels,
      rig: rBuilt.rig,
      flame: rFlame
    };
  });

  circuit3dState = {
    wrap,
    stateKey,
    renderer,
    pmremTex,
    scene,
    camera,
    curve,
    roadHalfWidth,
    playerCar: {
      group: playerGroup,
      wheels: playerBuilt.wheels,
      rig: playerBuilt.rig,
      flame: playerFlame,
      ring: playerRing
    },
    rivalCars: rivalMeshes,
    minimapCanvas: wrap.querySelector('.rrCircuit3dMinimap'),
    labelsHost: wrap.querySelector('[data-rr-3d-labels]')
  };
  return circuit3dState;
}

export function render3dCircuitFrame(hostEl, game, standings = [], playerName = 'YOU', liveryKey = 'factory', rimKey = 'factory') {
  if (!hostEl || !game || game.raceMode !== 'circuit3d') return;
  const st = ensure3dCircuitRaceMounted(hostEl, game, game.selectedVehicleKey || 'hatchback', liveryKey, rimKey);
  if (!st) return;

  const width = Math.max(320, hostEl.clientWidth || 420);
  const height = Math.max(240, hostEl.clientHeight || 340);
  if (st.renderer.domElement.width !== width || st.renderer.domElement.height !== height) {
    st.renderer.setSize(width, height, false);
    st.camera.aspect = width / height;
    st.camera.updateProjectionMatrix();
  }

  const routeLen = Math.max(1, game.route?.length || 9800);
  const upVec = new THREE.Vector3(0, 1, 0);
  const laneOffsets3D = [-21, -7, 7, 21];

  const laneCoord = (lanePos) => {
    const clamped = Math.max(0, Math.min(3, Number(lanePos) || 0));
    const low = Math.floor(clamped);
    const high = Math.min(3, low + 1);
    const f = clamped - low;
    return laneOffsets3D[low] + (laneOffsets3D[high] - laneOffsets3D[low]) * f;
  };

  // 1. Position Player True 3D Car along the 3D Circuit Spline + Full 60fps 3D Suspension/Wheel Animation Rig
  const pProgress = Math.max(0, Math.min(0.999, game.distancePx / routeLen));
  const pPoint = st.curve.getPointAt(pProgress);
  const pTan = st.curve.getTangentAt(pProgress).normalize();
  const pRight = new THREE.Vector3().crossVectors(pTan, upVec).normalize();
  const pLateral = laneCoord(game.playerLanePos ?? 2);

  const pWorldPos = pPoint.clone().addScaledVector(pRight, pLateral);
  st.playerCar.group.position.copy(pWorldPos);
  const yaw = Math.atan2(-pTan.z, pTan.x);
  const steerTilt = Number(game.steerTilt) || 0;
  st.playerCar.group.rotation.set(0, yaw - steerTilt * 1.35, 0);

  const speedRatio = Math.max(0, Math.min(1, (Number(game.speedKph) || 0) / Math.max(140, Number(game.maxSpeedKph) || 220)));
  const isBraking = Boolean(game.braking || (game.controls && game.controls.brake));
  animateCarRig(st.playerCar.rig, {
    wheelSpin: Number(game.wheelRotation) || 0,
    steerAngle: -steerTilt * 1.85,
    accelPitch: game.boostActive ? 0.058 : speedRatio * 0.024,
    brakeDive: isBraking ? 0.048 : 0,
    bodyRoll: steerTilt * 0.42,
    rpmRatio: 0.25 + speedRatio * 0.75,
    boostActive: Boolean(game.boostActive),
    timeSec: Number(game.elapsedTime) || 0
  });
  st.playerCar.flame.visible = Boolean(game.boostActive);

  // 2. Position Rival True 3D Cars along the 3D Circuit Spline + 3D Animation Rig
  const rankMap = new Map(standings.map((r) => [r.id, r]));
  (game.liveRivals || []).forEach((rival, idx) => {
    const rMesh = st.rivalCars[idx];
    if (!rMesh) return;
    const rDistPx = Math.max(0, rival.x - 80);
    const rProg = Math.max(0, Math.min(0.999, rDistPx / routeLen));
    const rPt = st.curve.getPointAt(rProg);
    const rTan = st.curve.getTangentAt(rProg).normalize();
    const rRight = new THREE.Vector3().crossVectors(rTan, upVec).normalize();
    const rLat = laneCoord(rival.lanePos ?? rival.laneIndex);
    const rPos = rPt.clone().addScaledVector(rRight, rLat);

    rMesh.group.position.copy(rPos);
    rMesh.group.rotation.set(0, Math.atan2(-rTan.z, rTan.x), 0);
    animateCarRig(rMesh.rig, {
      wheelSpin: Number(game.wheelRotation) || 0,
      steerAngle: Math.sin((Number(game.elapsedTime) || 0) * 2.2 + idx) * 0.14,
      accelPitch: rival.boostActive ? 0.048 : 0.018,
      brakeDive: 0,
      bodyRoll: 0,
      rpmRatio: 0.7,
      boostActive: Boolean(rival.boostActive),
      timeSec: (Number(game.elapsedTime) || 0) + idx
    });
    rMesh.flame.visible = Boolean(rival.boostActive);
  });

  // 3. Close-Up Dynamic 3D Chase Camera behind & above Player's True 3D Car
  const camBackDist = game.boostActive ? 41 : 34;
  const camHeight = 14.2;
  const desiredCamPos = pWorldPos.clone()
    .addScaledVector(pTan, -camBackDist)
    .add(new THREE.Vector3(0, camHeight, 0));
  st.camera.position.lerp(desiredCamPos, 0.24);

  const lookAheadPt = st.curve.getPointAt(Math.min(0.999, pProgress + 0.028))
    .addScaledVector(pRight, pLateral * 0.65)
    .add(new THREE.Vector3(0, 3.5, 0));
  st.camera.lookAt(lookAheadPt);

  st.renderer.render(st.scene, st.camera);

  // 4. Project 3D Car Positions to 2D Screen Labels (★ YOU + Rivals)
  if (st.labelsHost) {
    const projectLabel = (worldVec, text, color, isPlayer) => {
      const v = worldVec.clone().add(new THREE.Vector3(0, 11, 0));
      v.project(st.camera);
      if (v.z < -1 || v.z > 1) return '';
      const sx = (v.x * 0.5 + 0.5) * width;
      const sy = (-v.y * 0.5 + 0.5) * height;
      if (sx < 16 || sx > width - 16 || sy < 50 || sy > height - 16) return '';
      return `<div class="rr3dCarTag ${isPlayer ? 'is-you' : ''}" style="left:${sx.toFixed(1)}px;top:${sy.toFixed(1)}px;--tag-color:${color}">${text}</div>`;
    };

    const pRank = rankMap.get('player_you')?.rank || 1;
    let html = projectLabel(pWorldPos, `★ YOU (${playerName}) · P${pRank}`, '#35e58a', true);
    (game.liveRivals || []).forEach((rival, idx) => {
      const rMesh = st.rivalCars[idx];
      if (!rMesh) return;
      const rSt = rankMap.get(rival.id) || { rank: idx + 2, gapLabel: '+0m' };
      html += projectLabel(rMesh.group.position, `P${rSt.rank} ${rival.shortName} ${rSt.gapLabel}`, rival.color, false);
    });
    st.labelsHost.innerHTML = html;
  }

  // 5. Update Live Circuit Track Minimap in the corner
  if (st.minimapCanvas) {
    const mappedStandings = standings.map((r) => ({
      ...r,
      progressRatio: Math.max(0, Math.min(1, (r.distanceM || 0) / Math.max(1, game.route?.meters || 3200)))
    }));
    drawAreaTrackMapCanvas(st.minimapCanvas, {
      routeKey: game.routeKey || 'track',
      routeLabel: game.route?.label || '365 Circuit',
      stageName: game.stageCode || 'Manila',
      playerProgress: pProgress,
      standings: mappedStandings,
      compact: true
    });
  }
}
