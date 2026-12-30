import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createFaceTexture,
  createProductLabelTexture,
  createNoodleLidTexture,
  createCurryFilmTexture,
  createTeaEggShellTexture,
  getBrushedMetalRoughnessMap,
  getGlassReflectionTexture,
  createLicensePlateTexture,
  createCarEmblemTexture,
} from '../core/textures.js';
import { modelRegistry } from '../core/modelLoader.js';

const faceCache = { normal: null, scared: null, angry: null };
const labelCache = new Map();
let noodleLidTex = null;
let curryFilmTex = null;
let teaEggTex = null;

export function getFaceTexture(mood = 'normal') {
  if (!faceCache[mood]) faceCache[mood] = createFaceTexture(mood);
  return faceCache[mood];
}

function getProductLabel(product) {
  if (!labelCache.has(product.id)) {
    labelCache.set(product.id, createProductLabelTexture(product));
  }
  return labelCache.get(product.id);
}

/**
 * High-FPS Photorealistic Architectural Tempered Glass
 * Combines diagonal fluorescent reflection streaks + bevel sheen + clearcoat + strong HDRI Fresnel reflections!
 */
export function createPhysicalGlassMaterial(tint = '#e6f4ff', opacity = 0.30) {
  return new THREE.MeshPhysicalMaterial({
    color: tint,
    map: getGlassReflectionTexture(),
    roughness: 0.03,
    metalness: 0.16,
    ior: 1.52,
    transparent: true,
    opacity: Math.max(0.28, opacity),
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    envMapIntensity: 3.4,
    depthWrite: false,
  });
}

// Procedural condensation roughness map for chilled aluminum cans
function createCondensationRoughnessMap() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#383838'; // shiny metallic base
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1.2 + Math.random() * 3.2;
    ctx.fillStyle = i % 3 === 0 ? '#141414' : '#7a7a7a';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
let condensationTex = null;

// High-detail First-Person Right Hand & Convenience Store Uniform Sleeve (for Slapping & Throw Follow-Through)
export function createPlayerHandMesh() {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f1c29b', roughness: 0.56 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 });
  const stripeGreen = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.5 });
  const stripeOrange = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.5 });

  const forearm = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.11, 0.34, 3, 0.03), sleeveMat);
  forearm.position.set(0, 0, 0.22);
  const cuffG = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.114, 0.025), stripeGreen);
  cuffG.position.set(0, 0, 0.07);
  const cuffO = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.114, 0.018), stripeOrange);
  cuffO.position.set(0, 0, 0.095);

  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.08, 14).rotateX(Math.PI / 2), skinMat);
  wrist.position.set(0, 0, 0.03);

  const palm = new THREE.Mesh(new RoundedBoxGeometry(0.105, 0.036, 0.115, 3, 0.015), skinMat);
  palm.position.set(0, 0, -0.045);

  const fingerGeo = new RoundedBoxGeometry(0.021, 0.024, 0.095, 2, 0.008);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(fingerGeo, skinMat);
    const lenScale = i === 1 || i === 2 ? 1.05 : i === 3 ? 0.82 : 0.94;
    f.scale.z = lenScale;
    f.position.set(-0.036 + i * 0.024, 0.003, -0.135);
    g.add(f);
  }

  const thumb = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.024, 0.068, 2, 0.008), skinMat);
  thumb.position.set(-0.064, 0.006, -0.055);
  thumb.rotation.y = 0.55;

  g.add(forearm, cuffG, cuffO, wrist, palm, thumb);
  return g;
}

export function createProductMesh(product) {
  // Preserve exact real-world Blender metric scale when .glb is present in public/models/
  const custom = modelRegistry.cloneIfPresent(product.id, null);
  if (custom) return custom;

  const g = new THREE.Group();
  const labelTex = getProductLabel(product);
  const glossyLabelMat = new THREE.MeshPhysicalMaterial({
    map: labelTex,
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.5,
  });

  if (product.shape === 'can' || product.shape === 'tallcan' || product.shape === 'shortcan') {
    // Real Aluminum Can (330ml Cola / 500ml Gold Medal Taiwan Beer / 240ml Mr. Brown Coffee)
    if (!condensationTex) condensationTex = createCondensationRoughnessMap();
    const aluMat = new THREE.MeshPhysicalMaterial({
      color: '#eceff4',
      roughnessMap: getBrushedMetalRoughnessMap(),
      roughness: 0.14,
      metalness: 0.96,
      clearcoat: 0.45,
      envMapIntensity: 2.2,
    });
    const bodyMat = new THREE.MeshPhysicalMaterial({
      map: labelTex,
      roughnessMap: condensationTex,
      roughness: 0.18,
      metalness: 0.78,
      clearcoat: 0.75,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.9,
    });
    const hScale = product.shape === 'tallcan' ? 1.24 : product.shape === 'shortcan' ? 0.84 : 1.0;
    const rScale = product.shape === 'shortcan' ? 0.88 : 1.0;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.052 * rScale, 0.052 * rScale, 0.148 * hScale, 32, 1, true), bodyMat);
    body.position.y = 0.092 * hScale;

    const topProfile = [
      new THREE.Vector2(0.052, 0.166),
      new THREE.Vector2(0.0505, 0.174),
      new THREE.Vector2(0.0445, 0.185),
      new THREE.Vector2(0.0435, 0.192),
      new THREE.Vector2(0.046, 0.197),
      new THREE.Vector2(0.0425, 0.198),
      new THREE.Vector2(0.0395, 0.190),
      new THREE.Vector2(0.0, 0.190),
    ];
    const topCap = new THREE.Mesh(new THREE.LatheGeometry(topProfile, 32), aluMat);
    topCap.scale.set(rScale, hScale, rScale);

    const botProfile = [
      new THREE.Vector2(0.0, 0.008),
      new THREE.Vector2(0.034, 0.002),
      new THREE.Vector2(0.044, 0.001),
      new THREE.Vector2(0.049, 0.008),
      new THREE.Vector2(0.052, 0.018),
    ];
    const botCap = new THREE.Mesh(new THREE.LatheGeometry(botProfile, 32), aluMat);
    botCap.scale.set(rScale, 1, rScale);

    const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.004, 12), aluMat);
    rivet.position.set(0, 0.192 * hScale, 0);
    const tabRing = new THREE.Mesh(new THREE.TorusGeometry(0.0105, 0.0025, 8, 18).rotateX(Math.PI / 2), aluMat);
    tabRing.scale.set(0.85, 1, 1.35);
    tabRing.position.set(0, 0.1935 * hScale, 0.013);
    const scoreHole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.0015, 14),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.92, roughness: 0.25 })
    );
    scoreHole.scale.set(0.85, 1, 1.25);
    scoreHole.position.set(0, 0.1908 * hScale, -0.015);
    g.add(body, topCap, botCap, rivet, tabRing, scoreHole);
  } else if (product.shape === 'pet') {
    const petMat = createPhysicalGlassMaterial('#dcfce7', 0.30);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.155, 22), petMat);
    body.position.y = 0.08;
    const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.036, 0.052, 22), petMat);
    shoulder.position.y = 0.182;
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.145, 18), new THREE.MeshPhysicalMaterial({ color: '#15803d', roughness: 0.1, transparent: true, opacity: 0.72 }));
    liq.position.y = 0.078;
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.0375, 0.0375, 0.082, 24, 1, true), glossyLabelMat);
    label.position.y = 0.088;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.022, 16), new THREE.MeshPhysicalMaterial({ color: '#16a34a', roughness: 0.28, clearcoat: 0.4 }));
    cap.position.y = 0.218;
    g.add(body, shoulder, liq, label, cap);
  } else if (product.shape === 'foilpack') {
    const pack = new THREE.Mesh(new RoundedBoxGeometry(0.064, 0.136, 0.044, 2, 0.004), glossyLabelMat);
    pack.position.y = 0.068;
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.115, 8), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 }));
    straw.position.set(0.034, 0.068, 0);
    g.add(pack, straw);
  } else if (product.shape === 'smallcup') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.034, 0.106, 22, 1, true), glossyLabelMat);
    cup.position.y = 0.053;
    const lid = new THREE.Mesh(new THREE.CircleGeometry(0.049, 22).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#fef08a', roughness: 0.24, clearcoat: 0.5 }));
    lid.position.y = 0.107;
    g.add(cup, lid);
  } else if (product.shape === 'box') {
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.098, 0.185, 0.03, 2, 0.003), glossyLabelMat);
    box.position.y = 0.093;
    g.add(box);
  } else if (product.shape === 'bread') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.072, 18, 14), glossyLabelMat);
    bun.scale.set(1.15, 0.58, 0.96);
    bun.position.y = 0.04;
    const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.079, 14, 10), createPhysicalGlassMaterial('#ffffff', 0.22));
    wrap.scale.set(1.26, 0.65, 1.04);
    wrap.position.y = 0.044;
    g.add(bun, wrap);
  } else if (product.shape === 'onigiri') {
    const tri = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.038, 3).rotateX(Math.PI / 2), glossyLabelMat);
    tri.position.y = 0.054;
    const tape = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.088, 0.041), new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.25 }));
    tape.position.y = 0.058;
    g.add(tri, tape);
  } else if (product.shape === 'sandwich') {
    const bread = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.058, 3).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.72 }));
    bread.position.y = 0.058;
    const ham = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.076, 0.01), new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 }));
    ham.position.set(0, 0.054, -0.008);
    const lettuce = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.078, 0.01), new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.5 }));
    lettuce.position.set(0, 0.054, 0.008);
    const label = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.044, 0.004), glossyLabelMat);
    label.position.set(0, 0.05, 0.031);
    g.add(bread, ham, lettuce, label);
  } else if (product.shape === 'pasta') {
    const tray = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.048, 0.165, 3, 0.018), new THREE.MeshPhysicalMaterial({ color: '#18181b', roughness: 0.28, clearcoat: 0.5 }));
    tray.position.y = 0.024;
    const cheese = new THREE.Mesh(new RoundedBoxGeometry(0.185, 0.02, 0.132, 2, 0.008), new THREE.MeshPhysicalMaterial({ color: '#facc15', roughness: 0.24, clearcoat: 0.7 }));
    cheese.position.y = 0.044;
    const film = new THREE.Mesh(new RoundedBoxGeometry(0.226, 0.01, 0.172, 2, 0.01), createPhysicalGlassMaterial('#ffffff', 0.22));
    film.position.y = 0.054;
    const sticker = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.004, 0.068), glossyLabelMat);
    sticker.position.set(0, 0.061, 0.035);
    g.add(tray, cheese, film, sticker);
  } else if (product.shape === 'pudding') {
    const custard = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.052, 20), new THREE.MeshPhysicalMaterial({ color: '#fde047', roughness: 0.16, clearcoat: 0.8 }));
    custard.position.y = 0.028;
    const caramel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.027, 0.012, 20), new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.15 }));
    caramel.position.y = 0.006;
    const lid = new THREE.Mesh(new THREE.CircleGeometry(0.042, 20).rotateX(-Math.PI / 2), glossyLabelMat);
    lid.position.y = 0.055;
    g.add(custard, caramel, lid);
  } else if (product.shape === 'bottle') {
    // Real 統一 PH9.0 鹼性離子水 2000ml: multi-ribbed crystal PET bottle + cyan/navy label + sky-blue ribbed screw cap
    const bottleProfile = [
      new THREE.Vector2(0.0, 0.005),
      new THREE.Vector2(0.064, 0.001),
      new THREE.Vector2(0.074, 0.016),
      new THREE.Vector2(0.074, 0.072),
      new THREE.Vector2(0.068, 0.08),
      new THREE.Vector2(0.073, 0.088),
      new THREE.Vector2(0.072, 0.215),
      new THREE.Vector2(0.068, 0.222),
      new THREE.Vector2(0.074, 0.23),
      new THREE.Vector2(0.073, 0.275),
      new THREE.Vector2(0.044, 0.32),
      new THREE.Vector2(0.027, 0.345),
      new THREE.Vector2(0.027, 0.365),
    ];
    const petMat = createPhysicalGlassMaterial('#dff5ff', 0.28);
    const body = new THREE.Mesh(new THREE.LatheGeometry(bottleProfile, 28), petMat);
    const waterCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.067, 0.068, 0.29, 20),
      new THREE.MeshPhysicalMaterial({ color: '#bae6fd', roughness: 0.05, clearcoat: 1.0, transparent: true, opacity: 0.42, envMapIntensity: 2.0 })
    );
    waterCore.position.y = 0.155;
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.0745, 0.0745, 0.125, 28, 1, true), glossyLabelMat);
    label.position.y = 0.152;
    const capMat = new THREE.MeshPhysicalMaterial({ color: '#0ea5e9', roughness: 0.25, clearcoat: 0.5, envMapIntensity: 1.4 });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.036, 20), capMat);
    cap.position.y = 0.376;
    const sealRing = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 8, 20).rotateX(Math.PI / 2), capMat);
    sealRing.position.y = 0.354;
    g.add(body, waterCore, label, cap, sealRing);
  } else if (product.id === 'curry') {
    // Real 7-11 爪哇咖哩飯: round white microwave bowl + rice + rich glossy curry pool + potato/carrot cubes + half-orange film seal
    if (!curryFilmTex) curryFilmTex = createCurryFilmTexture();
    const bowlProfile = [
      new THREE.Vector2(0.0, 0.002),
      new THREE.Vector2(0.095, 0.002),
      new THREE.Vector2(0.112, 0.048),
      new THREE.Vector2(0.124, 0.052),
      new THREE.Vector2(0.124, 0.048),
      new THREE.Vector2(0.106, 0.044),
      new THREE.Vector2(0.09, 0.006),
      new THREE.Vector2(0.0, 0.006),
    ];
    const bowl = new THREE.Mesh(
      new THREE.LatheGeometry(bowlProfile, 28),
      new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.22, clearcoat: 0.6, envMapIntensity: 1.4 })
    );
    const rice = new THREE.Mesh(
      new THREE.CylinderGeometry(0.096, 0.088, 0.028, 20, 1, false, Math.PI * 0.5, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#fafaf9', roughness: 0.78 })
    );
    rice.position.set(0, 0.024, 0);
    const curryPool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.09, 0.026, 20, 1, false, -Math.PI * 0.5, Math.PI),
      new THREE.MeshPhysicalMaterial({ color: '#78350f', roughness: 0.14, clearcoat: 0.9, envMapIntensity: 1.8 })
    );
    curryPool.position.set(0, 0.023, 0);
    const potatoMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.45 });
    const carrotMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.4 });
    for (let i = 0; i < 4; i++) {
      const chunk = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.018, 0.022, 2, 0.005), i % 2 === 0 ? potatoMat : carrotMat);
      chunk.position.set(0.03 + (i % 2) * 0.032, 0.036, -0.035 + Math.floor(i / 2) * 0.055);
      chunk.rotation.y = i * 0.7;
      g.add(chunk);
    }
    const clearFilm = new THREE.Mesh(new THREE.CircleGeometry(0.122, 28).rotateX(-Math.PI / 2), createPhysicalGlassMaterial('#ffffff', 0.2));
    clearFilm.position.y = 0.053;
    const printedFilm = new THREE.Mesh(
      new THREE.CircleGeometry(0.122, 28).rotateX(-Math.PI / 2),
      new THREE.MeshPhysicalMaterial({ map: curryFilmTex, transparent: true, roughness: 0.16, clearcoat: 0.9, envMapIntensity: 1.8 })
    );
    printedFilm.position.y = 0.054;
    g.add(bowl, rice, curryPool, clearFilm, printedFilm);
  } else if (product.shape === 'bento') {
    // Real 7-11 奮起湖排骨便當: cream-white rounded-square tray + braised rib, cabbage, sausage + clear film + black/gold label
    const trayMat = new THREE.MeshPhysicalMaterial({ color: '#f5f5f4', roughness: 0.26, clearcoat: 0.5, envMapIntensity: 1.3 });
    const tray = new THREE.Mesh(new RoundedBoxGeometry(0.23, 0.052, 0.22, 3, 0.018), trayMat);
    tray.position.y = 0.026;
    const rimFlange = new THREE.Mesh(new RoundedBoxGeometry(0.244, 0.008, 0.234, 2, 0.014), trayMat);
    rimFlange.position.y = 0.052;
    const rice = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.024, 0.18, 2, 0.008), new THREE.MeshStandardMaterial({ color: '#fafaf9', roughness: 0.78 }));
    rice.position.set(0, 0.042, 0);
    const porkRib = new THREE.Mesh(
      new RoundedBoxGeometry(0.115, 0.022, 0.14, 3, 0.009),
      new THREE.MeshPhysicalMaterial({ color: '#7c2d12', roughness: 0.25, clearcoat: 0.65, envMapIntensity: 1.5 })
    );
    porkRib.position.set(-0.04, 0.052, 0.005);
    const cabbage = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.018, 0.09, 2, 0.008), new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.6 }));
    cabbage.position.set(0.052, 0.05, -0.04);
    const sausage = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.055, 6, 10).rotateZ(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#991b1b', roughness: 0.28, clearcoat: 0.6 }));
    sausage.position.set(0.055, 0.05, 0.045);
    const veg = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.55 }));
    veg.scale.set(1.2, 0.55, 1.0);
    veg.position.set(-0.04, 0.052, -0.065);
    const clearWrap = new THREE.Mesh(new RoundedBoxGeometry(0.242, 0.014, 0.232, 2, 0.01), createPhysicalGlassMaterial('#ffffff', 0.22));
    clearWrap.position.y = 0.06;
    const frontBand = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.004, 0.064), glossyLabelMat);
    frontBand.position.set(0, 0.068, 0.062);
    g.add(tray, rimFlange, rice, porkRib, cabbage, sausage, veg, clearWrap, frontBand);
  } else if (product.shape === 'cup') {
    // Real 滿漢大餐 蔥燒牛肉麵 碗裝: wide flared bowl + stepped curled rim + domed golden peel-off lid
    if (!noodleLidTex) noodleLidTex = createNoodleLidTexture();
    const bowlBody = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.064, 0.096, 28, 1, true), glossyLabelMat);
    bowlBody.position.y = 0.048;
    const bowlBase = new THREE.Mesh(new THREE.CircleGeometry(0.064, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f5f5f4', roughness: 0.5 }));
    bowlBase.position.y = 0.001;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.096, 0.0055, 8, 28).rotateX(Math.PI / 2),
      new THREE.MeshPhysicalMaterial({ color: '#fbbf24', roughness: 0.24, clearcoat: 0.5 })
    );
    rim.position.y = 0.096;
    const lidMat = new THREE.MeshPhysicalMaterial({ map: noodleLidTex, roughness: 0.2, clearcoat: 0.65, envMapIntensity: 1.6 });
    const lid = new THREE.Mesh(new THREE.CircleGeometry(0.096, 28).rotateX(-Math.PI / 2), lidMat);
    lid.position.y = 0.099;
    g.add(bowlBody, bowlBase, rim, lid);
  } else if (product.shape === 'carton') {
    // Real 義美厚奶茶 946ml 屋型紙盒: glossy gable-top carton + triangular roof + fin + 3D white screw spout cap!
    const cartonBody = new THREE.Mesh(new RoundedBoxGeometry(0.096, 0.205, 0.096, 2, 0.004), glossyLabelMat);
    cartonBody.position.y = 0.1025;
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-0.048, 0);
    gableShape.lineTo(0.048, 0);
    gableShape.lineTo(0, 0.048);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.096, bevelEnabled: false });
    gableGeo.translate(0, 0, -0.048);
    gableGeo.rotateY(Math.PI / 2);
    const roofMat = new THREE.MeshPhysicalMaterial({ color: '#991b1b', roughness: 0.28, clearcoat: 0.4 });
    const roof = new THREE.Mesh(gableGeo, roofMat);
    roof.position.y = 0.205;
    const topFin = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.024, 0.008), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 }));
    topFin.position.y = 0.262;
    const spoutCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.018, 0.018, 18),
      new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.22, clearcoat: 0.6 })
    );
    spoutCap.position.set(0, 0.236, 0.025);
    spoutCap.rotation.x = Math.PI / 4;
    g.add(cartonBody, roof, topFin, spoutCap);
  } else if (product.shape === 'egg') {
    // Real Cracked Tea-Stained Marble Tea-Egg with glossy wet broth sheen
    if (!teaEggTex) teaEggTex = createTeaEggShellTexture();
    const egg = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 20, 18),
      new THREE.MeshPhysicalMaterial({ map: teaEggTex, roughness: 0.18, clearcoat: 0.72, clearcoatRoughness: 0.12, envMapIntensity: 1.6 })
    );
    egg.scale.set(0.84, 1.18, 0.84);
    egg.position.y = 0.06;
    g.add(egg);
  } else {
    // Real 樂事 Lay's 九州岩燒海苔 Puffed Metallic Foil Pillow Bag (pinched top/bottom, puffed middle!)
    const bagGeo = new THREE.BoxGeometry(0.185, 0.24, 0.072, 8, 10, 4);
    const pos = bagGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const yNorm = pos.getY(i) / 0.12;
      const xNorm = pos.getX(i) / 0.0925;
      const puff = Math.max(0.08, (1 - yNorm * yNorm * 0.92) * (1 - xNorm * xNorm * 0.22));
      pos.setZ(i, pos.getZ(i) * puff * 1.15);
    }
    bagGeo.computeVertexNormals();
    const foilMat = new THREE.MeshPhysicalMaterial({
      map: labelTex,
      roughness: 0.22,
      metalness: 0.36,
      clearcoat: 0.6,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.75,
    });
    const bag = new THREE.Mesh(bagGeo, foilMat);
    bag.position.y = 0.13;
    const crimpMat = new THREE.MeshPhysicalMaterial({ color: '#65a30d', roughness: 0.25, metalness: 0.45, envMapIntensity: 1.6 });
    const crimpT = new THREE.Mesh(new THREE.BoxGeometry(0.188, 0.016, 0.006), crimpMat);
    crimpT.position.y = 0.252;
    const crimpB = crimpT.clone();
    crimpB.position.y = 0.008;
    g.add(bag, crimpT, crimpB);
  }

  g.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = false;
      c.receiveShadow = true;
    }
  });
  return g;
}

export function createScannerMesh() {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.28, metalness: 0.45 });
  const gripMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72 });
  const laserMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.6 });

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.027, 0.165, 16), gripMat);
  handle.rotation.x = 0.28;
  handle.position.set(0, -0.045, 0.025);

  const head = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.058, 0.13, 3, 0.014), darkMat);
  head.position.set(0, 0.04, -0.02);

  const windowLens = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.026, 0.012), laserMat);
  windowLens.position.set(0, 0.04, -0.086);

  const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#4ade80', emissiveIntensity: 1.4 }));
  statusLed.position.set(0, 0.072, -0.02);

  const trigger = new THREE.Mesh(new RoundedBoxGeometry(0.016, 0.036, 0.026, 2, 0.004), new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 }));
  trigger.position.set(0, -0.005, -0.01);

  g.add(handle, head, windowLens, statusLed, trigger);
  return g;
}

export function createWeaponMesh(weaponId) {
  const custom = modelRegistry.cloneIfPresent(weaponId, 0.3);
  if (custom) return custom;

  const g = new THREE.Group();
  if (weaponId === 'watergun') {
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.095, 0.13, 0.48, 3, 0.02), new THREE.MeshStandardMaterial({ color: '#06b6d4', roughness: 0.25 }));
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.26, 16).rotateX(Math.PI / 2), createPhysicalGlassMaterial('#fde047', 0.45));
    tank.position.set(0, 0.105, 0.04);
    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.35 }));
    pump.position.set(0, -0.055, -0.14);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.028, 0.12, 12).rotateX(Math.PI / 2), pump.material);
    nozzle.position.set(0, 0.01, -0.29);
    const grip = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.145, 0.075, 2, 0.012), new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.45 }));
    grip.position.set(0, -0.1, 0.12);
    grip.rotation.x = 0.25;
    g.add(body, tank, pump, nozzle, grip);
  } else if (weaponId === 'pistol') {
    const metal = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.2, metalness: 0.85, envMapIntensity: 1.4 });
    const barrelMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.15, metalness: 0.92 });
    const gripMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.82 });
    const slide = new THREE.Mesh(new RoundedBoxGeometry(0.056, 0.068, 0.29, 2, 0.008), metal);
    slide.position.set(0, 0.032, -0.04);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 14).rotateX(Math.PI / 2), barrelMat);
    barrel.position.set(0, 0.036, -0.19);
    const lower = new THREE.Mesh(new RoundedBoxGeometry(0.052, 0.035, 0.25, 2, 0.006), gripMat);
    lower.position.set(0, -0.012, -0.02);
    const grip = new THREE.Mesh(new RoundedBoxGeometry(0.048, 0.135, 0.078, 2, 0.01), gripMat);
    grip.position.set(0, -0.065, 0.065);
    grip.rotation.x = 0.22;
    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.02), new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#4ade80', emissiveIntensity: 1.4 }));
    sight.position.set(0, 0.072, -0.16);
    g.add(slide, barrel, lower, grip, sight);
  } else if (weaponId === 'laser') {
    const chassis = new THREE.Mesh(new RoundedBoxGeometry(0.115, 0.135, 0.65, 3, 0.02), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.18, metalness: 0.72 }));
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 0.5), new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.8 }));
    rail.position.set(0, 0.078, -0.05);
    const coilMat = new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 1.8 });
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 10, 18), coilMat);
      ring.position.set(0, 0.01, -0.06 - i * 0.1);
      g.add(ring);
    }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 12).rotateX(Math.PI / 2), coilMat);
    core.position.set(0, 0.01, -0.2);
    const grip = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.155, 0.08, 2, 0.012), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.65 }));
    grip.position.set(0, -0.11, 0.16);
    grip.rotation.x = 0.22;
    g.add(chassis, rail, core, grip);
  } else {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.98, 22).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3f6212', roughness: 0.45, metalness: 0.4 }));
    const collarF = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.14, 22).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.32, metalness: 0.72 }));
    collarF.position.z = -0.5;
    const collarR = collarF.clone();
    collarR.position.z = 0.46;
    const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.074, 0.18, 18).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.3 }));
    warhead.position.z = -0.56;
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.22, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.8 }));
    scope.position.set(0.095, 0.075, -0.05);
    const grip = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.15, 0.07, 2, 0.01), new THREE.MeshStandardMaterial({ color: '#111827' }));
    grip.position.set(0, -0.12, -0.05);
    g.add(tube, collarF, collarR, warhead, scope, grip);
  }
  return g;
}

/**
 * Photorealistic Sculpted Human Character
 * Anatomical LatheGeometry contoured torso/chest/waist, sloped shoulders, layered collar/placket/belt,
 * tapered sleeves & pants, detailed sneakers with toe-caps, and multi-layered sculpted hair & shaded face!
 */
export function createCharacterMesh(options = {}) {
  const {
    role = 'customer',
    shirtColor = '#3b82f6',
    pantsColor = '#1e293b',
    scale = 1.0,
  } = options;

  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: '#eec19c', roughness: 0.54 });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: role === 'police' ? '#1e3a8a' : role === 'manager' ? '#991b1b' : shirtColor,
    roughness: 0.66,
  });
  const undershirtMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: role === 'police' ? '#0f172a' : pantsColor,
    roughness: 0.78,
  });
  const beltMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.42 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.92, roughness: 0.16 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: role === 'police' ? '#09090b' : '#f1f5f9', roughness: 0.48 });
  const shoeAccentMat = new THREE.MeshStandardMaterial({ color: role === 'police' ? '#1e293b' : '#334155', roughness: 0.55 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.85 });

  // 1. Articulated Anatomical Legs with tapered denim/trousers, pant cuffs & detailed sneakers
  const makeLeg = (xOff) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.81, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.36, 16), pantsMat);
    thigh.position.y = -0.18;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.067, 12, 10), pantsMat);
    knee.position.y = -0.36;
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.054, 0.34, 16), pantsMat);
    calf.position.y = -0.53;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.03, 14), pantsMat);
    cuff.position.y = -0.69;
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.04, 12), undershirtMat);
    ankle.position.y = -0.71;
    // Detailed Sneaker (midsole, upper vamp, rounded toe cap, heel counter)
    const sole = new THREE.Mesh(new RoundedBoxGeometry(0.115, 0.032, 0.245, 2, 0.012), soleMat);
    sole.position.set(0, -0.79, 0.042);
    const upperShoe = new THREE.Mesh(new RoundedBoxGeometry(0.106, 0.066, 0.22, 3, 0.025), shoeMat);
    upperShoe.position.set(0, -0.75, 0.038);
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), soleMat);
    toeCap.scale.set(1.0, 0.62, 1.1);
    toeCap.position.set(0, -0.758, 0.135);
    const heelStrip = new THREE.Mesh(new RoundedBoxGeometry(0.108, 0.05, 0.045, 2, 0.01), shoeAccentMat);
    heelStrip.position.set(0, -0.75, -0.055);
    // Sculpted sneaker tongue & 3D shoelace bars
    const tongue = new THREE.Mesh(new RoundedBoxGeometry(0.068, 0.036, 0.05, 2, 0.008), shoeMat);
    tongue.position.set(0, -0.715, 0.065);
    tongue.rotation.x = -0.35;
    const laceMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 });
    for (let li = 0; li < 3; li++) {
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.008, 0.01), laceMat);
      lace.position.set(0, -0.722 - li * 0.011, 0.082 + li * 0.018);
      leg.add(lace);
    }
    // Outer trouser seam stripe
    const sideSeam = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.62, 0.012), beltMat);
    sideSeam.position.set(xOff < 0 ? -0.068 : 0.068, -0.36, 0);
    leg.add(thigh, knee, calf, cuff, ankle, sole, upperShoe, toeCap, heelStrip, tongue, sideSeam);
    return leg;
  };
  const leftLeg = makeLeg(-0.112);
  const rightLeg = makeLeg(0.112);

  // 2. Anatomical Contoured Torso (LatheGeometry waist -> ribcage -> broad chest -> tapered shoulders)
  const pelvis = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.16, 0.21, 3, 0.055), pantsMat);
  pelvis.position.y = 0.83;
  // 360-deg back denim/trouser pockets
  const pocketMat = new THREE.MeshStandardMaterial({ color: pantsMat.color.clone().multiplyScalar(0.84), roughness: 0.82 });
  for (const px of [-0.088, 0.088]) {
    const backPocket = new THREE.Mesh(new RoundedBoxGeometry(0.095, 0.092, 0.014, 2, 0.005), pocketMat);
    backPocket.position.set(px, 0.82, -0.106);
    root.add(backPocket);
  }

  const torsoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.175, 0.02),
    new THREE.Vector2(0.168, 0.12),
    new THREE.Vector2(0.188, 0.28),
    new THREE.Vector2(0.212, 0.44),
    new THREE.Vector2(0.205, 0.51),
    new THREE.Vector2(0.145, 0.56),
    new THREE.Vector2(0.068, 0.585),
    new THREE.Vector2(0.0, 0.585),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 24);
  torsoGeo.scale(1.08, 1.0, 0.62);
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.position.y = 0.86;

  // Waist Belt + Brushed Metallic Buckle
  const belt = new THREE.Mesh(new RoundedBoxGeometry(0.375, 0.042, 0.225, 2, 0.012), beltMat);
  belt.position.y = 0.885;
  const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.058, 0.046, 0.02, 2, 0.005), buckleMat);
  buckle.position.set(0, 0.885, 0.115);

  // Layered Collar + Front Placket + Shirt Hem
  const undershirtV = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, 0.07, 14), undershirtMat);
  undershirtV.position.y = 1.435;
  const collarL = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.045, 0.12, 2, 0.012), shirtMat);
  collarL.position.set(-0.052, 1.435, 0.02);
  collarL.rotation.set(0.15, 0.25, -0.35);
  const collarR = collarL.clone();
  collarR.position.x = 0.052;
  collarR.rotation.set(0.15, -0.25, 0.35);
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.44, 0.012), shirtMat);
  placket.position.set(0, 1.15, 0.13);
  // 360-deg back shoulder yoke seam & chest pocket detail
  const backYoke = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.014, 0.012), shirtMat);
  backYoke.position.set(0, 1.32, -0.128);
  const chestPocket = new THREE.Mesh(new RoundedBoxGeometry(0.072, 0.075, 0.012, 2, 0.004), shirtMat);
  chestPocket.position.set(0.095, 1.24, 0.13);
  root.add(backYoke, chestPocket);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.12, 16), skinMat);
  neck.position.y = 1.485;

  // 3. Natural Sloped Arms (no protruding giant spheres!)
  const makeArm = (xOff) => {
    const arm = new THREE.Group();
    arm.position.set(xOff, 1.36, 0);
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), shirtMat);
    deltoid.scale.set(0.92, 1.05, 0.95);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.24, 14), shirtMat);
    sleeve.position.y = -0.12;
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), skinMat);
    elbow.position.y = -0.245;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.034, 0.22, 14), skinMat);
    forearm.position.y = -0.36;
    const hand = new THREE.Mesh(new RoundedBoxGeometry(0.046, 0.092, 0.064, 2, 0.018), skinMat);
    hand.position.set(0, -0.5, 0.008);
    arm.add(deltoid, sleeve, elbow, forearm, hand);
    return arm;
  };
  const leftArm = makeArm(-0.242);
  const rightArm = makeArm(0.242);

  // 4. Anatomically Proportioned Oval Head + Jawline + High-Res Shaded Face + Nose + Ears
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.635;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.142, 24, 20), skinMat);
  cranium.scale.set(0.92, 1.08, 0.98);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.112, 18, 14), skinMat);
  jaw.scale.set(0.86, 0.92, 0.92);
  jaw.position.set(0, -0.058, 0.018);

  const faceMat = new THREE.MeshStandardMaterial({
    map: getFaceTexture(role === 'customer' ? 'normal' : 'angry'),
    roughness: 0.48,
  });
  const faceMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 22, 18, -Math.PI * 0.27, Math.PI * 0.54, Math.PI * 0.26, Math.PI * 0.52),
    faceMat
  );
  faceMesh.scale.set(0.92, 1.08, 0.99);
  faceMesh.rotation.y = Math.PI / 2;

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.042, 10).rotateX(Math.PI / 2), skinMat);
  nose.position.set(0, -0.012, 0.145);
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), skinMat);
  earL.scale.set(0.45, 1.15, 0.78);
  earL.position.set(-0.132, -0.01, -0.005);
  const earR = earL.clone();
  earR.position.x = 0.132;
  headGroup.add(cranium, jaw, faceMesh, nose, earL, earR);

  if (role === 'police') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.142, 0.095, 20), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 }));
    cap.position.y = 0.14;
    const capEmblem = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.9, roughness: 0.2 }));
    capEmblem.position.set(0, 0.145, 0.152);
    const brim = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.02, 0.14, 2, 0.008), new THREE.MeshStandardMaterial({ color: '#020617', roughness: 0.22 }));
    brim.position.set(0, 0.095, 0.125);
    headGroup.add(cap, capEmblem, brim);
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.04), new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#facc15', emissiveIntensity: 0.5, metalness: 0.9 }));
    badge.position.set(0.1, 1.25, 0.138);
    const shoulderLight = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.04), new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#3b82f6', emissiveIntensity: 1.5 }));
    shoulderLight.position.set(-0.18, 1.44, 0.06);
    root.add(badge, shoulderLight);
  } else if (role === 'manager') {
    const vest = new THREE.Mesh(torsoGeo.clone(), new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.55 }));
    vest.scale.set(1.04, 0.96, 1.06);
    vest.position.y = 0.87;
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.32, 0.018), new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.45 }));
    tie.position.set(0, 1.19, 0.138);
    const nametag = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.042, 0.014), new THREE.MeshStandardMaterial({ color: '#f8fafc' }));
    nametag.position.set(0.11, 1.28, 0.14);
    const hairMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.78 });
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.scale.set(0.95, 1.06, 1.02);
    hair.position.set(0, 0.02, -0.008);
    headGroup.add(hair);
    root.add(vest, tie, nametag);
  } else {
    // Multi-layered sculpted natural hair (crown + swept bangs + tapered back/sides)
    const hairColors = ['#18181b', '#271c15', '#3f2e21', '#5c3a21', '#1e293b'];
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColors[Math.floor(Math.random() * hairColors.length)], roughness: 0.78 });
    const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.151, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hairCrown.scale.set(0.96, 1.08, 1.02);
    hairCrown.position.set(0, 0.02, -0.006);
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.144, 16, 14), hairMat);
    hairBack.scale.set(0.92, 0.96, 0.75);
    hairBack.position.set(0, -0.01, -0.048);
    const bangs = new THREE.Mesh(new RoundedBoxGeometry(0.21, 0.055, 0.06, 3, 0.022), hairMat);
    bangs.position.set(0, 0.088, 0.115);
    bangs.rotation.x = 0.25;
    // Sculpted sideburns for realistic 3/4 & side profile
    const sbL = new THREE.Mesh(new RoundedBoxGeometry(0.026, 0.085, 0.042, 2, 0.01), hairMat);
    sbL.position.set(-0.132, 0.012, 0.028);
    const sbR = sbL.clone(); sbR.position.x = 0.132;
    headGroup.add(hairCrown, hairBack, bangs, sbL, sbR);

    if (Math.random() > 0.5) {
      const pack = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.36, 0.13, 3, 0.045), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72 }));
      pack.position.set(0, 1.15, -0.175);
      root.add(pack);
    }
  }

  const phone = new THREE.Mesh(new RoundedBoxGeometry(0.072, 0.128, 0.014, 2, 0.004), new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#38bdf8', emissiveIntensity: 0.7 }));
  phone.position.set(0, -0.5, 0.068);
  phone.visible = false;
  rightArm.add(phone);

  root.add(leftLeg, rightLeg, pelvis, torso, belt, buckle, undershirtV, collarL, collarR, placket, neck, leftArm, rightArm, headGroup);
  root.scale.setScalar(scale);

  root.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  root.userData.parts = { leftLeg, rightLeg, leftArm, rightArm, head: headGroup, faceMat, phone };
  return root;
}

const emblemCache = new Map();
function getBrandEmblem(brand) {
  if (!emblemCache.has(brand)) emblemCache.set(brand, createCarEmblemTexture(brand));
  return emblemCache.get(brand);
}

/**
 * Sculpted Aerodynamic Real-Brand 3D Cars (BMW M3 / Mercedes-Benz C300 / Toyota Altis & Taxi / Honda Civic)
 * Built via ExtrudeGeometry real side silhouette + brand-specific grilles, DRLs & crisp front/rear emblems!
 */
export function createCarMesh(brandInput = 'toyota') {
  const brand = brandInput === 'jp' ? 'toyota' : brandInput;
  const is89BmwBenz = brand === 'bmw' || brand === 'benz';
  const isTaxi = brand === 'toyota_taxi';

  const brandMeta = {
    bmw: { label: 'BMW M3', plate: 'BMW-8989', color: '#0f172a', metal: 0.85, rough: 0.14 },
    benz: { label: 'Mercedes-Benz C300', plate: 'AMG-0300', color: '#18181b', metal: 0.88, rough: 0.12 },
    toyota: { label: 'Toyota Altis', plate: 'TPE-8899', color: '#e2e8f0', metal: 0.45, rough: 0.24 },
    toyota_taxi: { label: 'Toyota 小黃計程車', plate: 'TDL-5568', color: '#facc15', metal: 0.35, rough: 0.26 },
    honda: { label: 'Honda Civic', plate: 'HND-2026', color: '#cbd5e1', metal: 0.55, rough: 0.22 },
  }[brand] || { label: 'Toyota Altis', plate: 'TPE-8899', color: '#e2e8f0', metal: 0.45, rough: 0.24 };

  const custom = modelRegistry.cloneIfPresent(brand, null);
  if (custom) {
    const wheels = [];
    let hazardMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 0 });
    custom.traverse((c) => {
      if (c.name && c.name.startsWith('Wheel_')) wheels.push(c);
      if (c.isMesh && c.name && c.name.startsWith('Hazard_') && c.material) {
        c.material = c.material.clone();
        hazardMat = c.material;
      }
    });
    custom.userData.wheels = wheels;
    custom.userData.hazardMat = hazardMat;
    custom.userData.isBmw = is89BmwBenz;
    custom.userData.brand = brand;
    custom.userData.brandLabel = brandMeta.label;
    return custom;
  }

  const g = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: brandMeta.color,
    roughness: brandMeta.rough,
    metalness: brandMeta.metal,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.65,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: is89BmwBenz ? '#030712' : '#1e293b',
    roughness: 0.04,
    metalness: 0.18,
    clearcoat: 1.0,
    envMapIntensity: 2.0,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.96, roughness: 0.08, envMapIntensity: 1.9 });
  const blackTrimMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.45, metalness: 0.3 });

  // 1. True Sculpted Aerodynamic Sedan Side Profile via ExtrudeGeometry
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-2.22, 0.32);
  sideShape.lineTo(2.24, 0.32);
  sideShape.quadraticCurveTo(2.36, 0.38, 2.34, 0.62);
  sideShape.quadraticCurveTo(2.3, 0.84, 2.1, 0.92);
  sideShape.lineTo(1.12, 1.02);
  sideShape.lineTo(0.54, 1.5);
  sideShape.quadraticCurveTo(-0.15, 1.58, -0.82, 1.48);
  sideShape.lineTo(-1.54, 1.08);
  sideShape.lineTo(-2.14, 1.0);
  sideShape.quadraticCurveTo(-2.28, 0.92, -2.28, 0.54);
  sideShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(sideShape, {
    depth: 1.84,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  bodyGeo.translate(0, 0, -0.92);
  const chassis = new THREE.Mesh(bodyGeo, bodyMat);
  g.add(chassis);

  // 2. Flush Dark-Tinted Windshield, Rear Glass & Side Cabin Windows
  const windF = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.64, 1.62), glassMat);
  windF.position.set(0.84, 1.25, 0);
  windF.rotation.z = 0.68;
  const windR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 1.58), glassMat);
  windR.position.set(-1.18, 1.27, 0);
  windR.rotation.z = -0.96;
  const sideWin = new THREE.Mesh(new RoundedBoxGeometry(1.72, 0.4, 1.89, 2, 0.04), glassMat);
  sideWin.position.set(-0.22, 1.26, 0);
  const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 1.91), blackTrimMat);
  bPillar.position.set(-0.18, 1.26, 0);
  g.add(windF, windR, sideWin, bPillar);

  // 360-deg Sculpted Exterior Details: Side Mirrors, Wipers, Door Seams, Flush Handles, Chrome Window Trim, Side Skirts & Wheel-Arch Flares
  const mirL = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.11, 0.24, 2, 0.03), bodyMat);
  mirL.position.set(0.74, 1.06, -1.06);
  const mirR = mirL.clone();
  mirR.position.z = 1.06;
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 4), bodyMat);
  fin.position.set(-0.78, 1.58, 0);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 1.68), blackTrimMat);
  diffuser.position.set(-2.22, 0.4, 0);
  // Windshield wipers resting at base of front glass
  for (const wz of [-0.34, 0.22]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, 0.56), blackTrimMat);
    wiper.position.set(1.06, 1.04, wz);
    wiper.rotation.y = 0.22;
    g.add(wiper);
  }
  // Both sides: 3D door panel seams, flush handles, chrome window beltline trim, side skirts, front intakes & recessed wheel arches
  for (const side of [-1, 1]) {
    const zSurface = side * 0.985;
    const beltTrim = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.024, 0.02), chromeMat);
    beltTrim.position.set(-0.22, 1.06, side * 0.96);
    const skirt = new THREE.Mesh(new RoundedBoxGeometry(2.05, 0.11, 0.09, 2, 0.02), blackTrimMat);
    skirt.position.set(0.0, 0.34, side * 0.96);
    for (const dx of [0.64, -0.18, -1.02]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.56, 0.012), blackTrimMat);
      seam.position.set(dx, 0.72, zSurface);
      g.add(seam);
    }
    for (const hx of [0.06, -0.78]) {
      const handle = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.036, 0.038, 2, 0.01), is89BmwBenz ? bodyMat : chromeMat);
      handle.position.set(hx, 0.92, side * 0.995);
      g.add(handle);
    }
    for (const wx of [1.38, -1.36]) {
      const well = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.16, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2), blackTrimMat);
      well.position.set(wx, 0.37, side * 0.91);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.036, 8, 22, Math.PI), bodyMat);
      arch.position.set(wx, 0.37, side * 0.975);
      g.add(well, arch);
    }
    const intake = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.14, 0.36, 2, 0.02), blackTrimMat);
    intake.position.set(2.31, 0.5, side * 0.68);
    const fog = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.032, 0.22), new THREE.MeshStandardMaterial({ color: '#f8fafc', emissive: '#e0f2fe', emissiveIntensity: 1.4 }));
    fog.position.set(2.35, 0.5, side * 0.68);
    g.add(beltTrim, skirt, intake, fog);
  }
  g.add(mirL, mirR, fin, diffuser);

  // 3. Unmistakable Front & Rear Real Brand Emblems (Hood + Grille + Trunk!)
  const emblemTex = getBrandEmblem(brand);
  const emblemMat = new THREE.MeshStandardMaterial({ map: emblemTex, transparent: true, roughness: 0.18, metalness: 0.6 });
  const hoodEmblem = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), emblemMat);
  hoodEmblem.rotation.x = -Math.PI / 2 + 0.14;
  hoodEmblem.rotation.z = -Math.PI / 2;
  hoodEmblem.position.set(2.02, 0.985, 0);
  const frontEmblem = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), emblemMat);
  frontEmblem.rotation.y = Math.PI / 2;
  frontEmblem.position.set(2.41, 0.74, 0);
  const rearEmblem = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), emblemMat);
  rearEmblem.rotation.y = -Math.PI / 2;
  rearEmblem.position.set(-2.35, 0.84, 0);
  g.add(hoodEmblem, frontEmblem, rearEmblem);

  // 4. Brand-Specific Iconic Front Grille, Headlights & Tail Lights
  if (brand === 'bmw') {
    const kgFrameL = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.3, 0.34, 2, 0.03), chromeMat);
    kgFrameL.position.set(2.35, 0.72, -0.22);
    const kgInL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.28), blackTrimMat);
    kgInL.position.set(2.36, 0.72, -0.22);
    const kgFrameR = kgFrameL.clone(); kgFrameR.position.z = 0.22;
    const kgInR = kgInL.clone(); kgInR.position.z = 0.22;
    const mColors = ['#38bdf8', '#1d4ed8', '#dc2626'];
    mColors.forEach((col, i) => {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.03), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.3 }));
      slat.position.set(2.365, 0.72, 0.14 + i * 0.035);
      g.add(slat);
    });
    const drlMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#7dd3fc', emissiveIntensity: 2.6 });
    for (const side of [-1, 1]) {
      const housing = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.17, 0.44, 2, 0.03), blackTrimMat);
      housing.position.set(2.26, 0.77, side * 0.68);
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 16).rotateY(Math.PI / 2), drlMat);
      ring1.position.set(2.33, 0.77, side * 0.6);
      const ring2 = ring1.clone();
      ring2.position.z = side * 0.76;
      g.add(housing, ring1, ring2);
    }
    const spoiler = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.055, 1.78, 2, 0.02), blackTrimMat);
    spoiler.position.set(-2.1, 1.07, 0);
    for (const ez of [-0.66, -0.52, 0.52, 0.66]) {
      const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.16, 12).rotateZ(Math.PI / 2), chromeMat);
      exh.position.set(-2.3, 0.38, ez);
      g.add(exh);
    }
    g.add(kgFrameL, kgInL, kgFrameR, kgInR, spoiler);
  } else if (brand === 'benz') {
    const grilleBg = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.3, 0.86, 2, 0.04), blackTrimMat);
    grilleBg.position.set(2.34, 0.73, 0);
    const chromeBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, 0.84), chromeMat);
    chromeBar.position.set(2.36, 0.73, 0);
    frontEmblem.scale.setScalar(1.25);
    frontEmblem.position.set(2.415, 0.73, 0);
    const drlMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e0f2fe', emissiveIntensity: 2.5 });
    for (const side of [-1, 1]) {
      const hl = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.18, 0.42, 2, 0.04), blackTrimMat);
      hl.position.set(2.26, 0.77, side * 0.7);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.032, 0.38), drlMat);
      brow.position.set(2.33, 0.83, side * 0.7);
      g.add(hl, brow);
    }
    for (const ez of [-0.58, 0.58]) {
      const exh = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.09, 0.22, 2, 0.02), chromeMat);
      exh.position.set(-2.3, 0.38, ez);
      g.add(exh);
    }
    g.add(grilleBg, chromeBar);
  } else if (brand === 'honda') {
    const wingBar = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.1, 1.38, 2, 0.02), chromeMat);
    wingBar.position.set(2.34, 0.78, 0);
    const lowerGrille = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.2, 1.05), blackTrimMat);
    lowerGrille.position.set(2.34, 0.56, 0);
    const drlMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fef08a', emissiveIntensity: 1.8 });
    for (const side of [-1, 1]) {
      const hl = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.14, 0.42, 2, 0.03), drlMat);
      hl.position.set(2.28, 0.78, side * 0.72);
      g.add(hl);
    }
    g.add(wingBar, lowerGrille);
  } else {
    const upperSlit = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.92), chromeMat);
    upperSlit.position.set(2.35, 0.78, 0);
    const lowerMouth = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.24, 1.24, 2, 0.02), blackTrimMat);
    lowerMouth.position.set(2.34, 0.54, 0);
    const drlMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fef08a', emissiveIntensity: 1.7 });
    for (const side of [-1, 1]) {
      const hl = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.15, 0.42, 2, 0.03), drlMat);
      hl.position.set(2.27, 0.79, side * 0.72);
      g.add(hl);
    }
    g.add(upperSlit, lowerMouth);
    if (isTaxi) {
      const taxiSign = new THREE.Mesh(
        new RoundedBoxGeometry(0.28, 0.18, 0.56, 2, 0.03),
        new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#facc15', emissiveIntensity: 1.2 })
      );
      taxiSign.position.set(-0.15, 1.62, 0);
      g.add(taxiSign);
    }
  }

  // 5. Sculpted LED Tail Lights + Connecting Light Bar, Framed License Plates & Hazard Lights
  const tailMat = new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#ef4444', emissiveIntensity: 2.3 });
  const tlL = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.16, 0.56, 2, 0.03), tailMat);
  tlL.position.set(-2.29, 0.82, -0.58);
  const tlR = tlL.clone();
  tlR.position.z = 0.58;
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.028, 1.48), tailMat);
  tailBar.position.set(-2.31, 0.84, 0);
  g.add(tlL, tlR, tailBar);

  const plateTex = createLicensePlateTexture(brandMeta.plate);
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.38 });
  const plateFrameF = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.21, 0.52), blackTrimMat);
  plateFrameF.position.set(2.365, 0.47, 0);
  const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.48), plateMat);
  plateF.position.set(2.38, 0.47, 0);
  const plateFrameR = plateFrameF.clone();
  plateFrameR.position.set(-2.325, 0.58, 0);
  const plateR = plateF.clone();
  plateR.position.set(-2.34, 0.58, 0);
  g.add(plateFrameF, plateF, plateFrameR, plateR);

  const hazardMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 0 });
  const hzFL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, 0.18), hazardMat);
  hzFL.position.set(2.32, 0.6, -0.86);
  const hzFR = hzFL.clone(); hzFR.position.z = 0.86;
  const hzRL = hzFL.clone(); hzRL.position.set(-2.29, 0.64, -0.84);
  const hzRR = hzFL.clone(); hzRR.position.set(-2.29, 0.64, 0.84);
  g.add(hzFL, hzFR, hzRL, hzRR);

  // 6. Sculpted 10-Spoke Twin-Y Alloy Wheels + Ventilated Brake Rotors + Sport Calipers
  const wheelGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.28, 24).rotateX(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.86 });
  const rimMat = new THREE.MeshPhysicalMaterial({ color: is89BmwBenz ? '#f1f5f9' : '#94a3b8', metalness: 0.95, roughness: 0.1, clearcoat: 0.6, envMapIntensity: 2.2 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.88, roughness: 0.32 });

  const wheels = [];
  for (const [wx, wy, wz] of [[1.38, 0.37, -0.96], [1.38, 0.37, 0.96], [-1.36, 0.37, -0.96], [-1.36, 0.37, 0.96]]) {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    const outerBarrel = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.026, 8, 22), rimMat);
    outerBarrel.position.z = wz > 0 ? 0.135 : -0.135;
    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.26, 18).rotateX(Math.PI / 2), rotorMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.315, 14).rotateX(Math.PI / 2), blackTrimMat);
    wg.add(tire, outerBarrel, rotor, hub);
    for (let sp = 0; sp < 5; sp++) {
      const ang = (sp / 5) * Math.PI;
      const spokeA = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.026, 0.305), rimMat);
      spokeA.rotation.z = ang - 0.11;
      const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.026, 0.305), rimMat);
      spokeB.rotation.z = ang + 0.11;
      wg.add(spokeA, spokeB);
    }
    const caliper = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.16, 0.24),
      new THREE.MeshStandardMaterial({ color: is89BmwBenz ? '#dc2626' : '#475569', roughness: 0.25, metalness: 0.5 })
    );
    caliper.position.set(0.08, 0.05, 0);
    wg.add(caliper);
    wg.position.set(wx, wy, wz);
    g.add(wg);
    wheels.push(wg);
  }

  g.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  g.userData.wheels = wheels;
  g.userData.hazardMat = hazardMat;
  g.userData.isBmw = is89BmwBenz;
  g.userData.brand = brand;
  g.userData.brandLabel = brandMeta.label;
  return g;
}
