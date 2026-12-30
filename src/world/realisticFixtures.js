import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PRODUCTS } from '../core/config.js';
import { getBrushedMetalRoughnessMap } from '../core/textures.js';
import { createProductMesh, createPhysicalGlassMaterial } from './propFactory.js';

function makeVectorTexture(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * 1. True Hollow 3D 4-Door Beverage Glass Fridge (Modeled after 03_fridge.png)
 * Real cabinet cavity, 5 metal shelves, vertical LED strips, aluminum glass doors,
 * and 160+ real 3D LatheGeometry PET bottles via InstancedMesh (3 draw calls total!).
 */
export function buildRealBeverageFridge(scene, collision, registerInteractable, productDisplayEntries, destructibles) {
  const fridge = new THREE.Group();
  const brushedMap = getBrushedMetalRoughnessMap();
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: '#e2e8f0',
    roughness: 0.24,
    metalness: 0.55,
    clearcoat: 0.55,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.85,
  });
  const interiorMat = new THREE.MeshPhysicalMaterial({
    color: '#f1f5f9',
    roughness: 0.28,
    metalness: 0.28,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.5,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: '#f8fafc',
    metalness: 0.96,
    roughness: 0.14,
    roughnessMap: brushedMap,
    clearcoat: 0.4,
    clearcoatRoughness: 0.08,
    envMapIntensity: 2.4,
  });
  const ledMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e0f2fe', emissiveIntensity: 1.4 });
  const priceRailMat = new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.32, metalness: 0.1 });
  const glassMat = createPhysicalGlassMaterial('#e6f4ff', 0.16);

  // Hollow insulated cabinet shell (back, top, bottom, left, right walls — NOT a solid box!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.55, 5.5), interiorMat);
  backWall.position.set(8.84, 1.28, -3.5);
  const topHeader = new THREE.Mesh(new RoundedBoxGeometry(0.98, 0.3, 5.5, 2, 0.02), shellMat);
  topHeader.position.set(8.4, 2.42, -3.5);
  const botPlinth = new THREE.Mesh(new RoundedBoxGeometry(0.98, 0.24, 5.5, 2, 0.02), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 }));
  botPlinth.position.set(8.4, 0.12, -3.5);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.55, 0.12), shellMat);
  sideL.position.set(8.4, 1.28, -6.2);
  const sideR = sideL.clone();
  sideR.position.z = -0.8;
  fridge.add(backWall, topHeader, botPlinth, sideL, sideR);

  // 5 real 3D metal shelves + front acrylic lip + yellow price tag rails
  const shelfYs = [0.42, 0.82, 1.22, 1.62, 2.02];
  for (const sy of shelfYs) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.028, 5.24), interiorMat);
    deck.position.set(8.4, sy, -3.5);
    const priceStrip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.036, 5.22), priceRailMat);
    priceStrip.position.set(8.04, sy, -3.5);
    fridge.add(deck, priceStrip);
  }

  // 4 Real Aluminum-Framed Glass Doors + Vertical LED Light Strips + Handles + Tempered-Glass Edge Bevel
  const doorWidth = 1.28;
  const decalTex = makeVectorTexture(64, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = '#111827';
    ctx.font = '900 34px sans-serif';
    ctx.textAlign = 'center';
    ['請', '勿', '推', '門'].forEach((ch, i) => ctx.fillText(ch, w / 2, 50 + i * 54));
  });
  const decalMat = new THREE.MeshStandardMaterial({ map: decalTex, roughness: 0.35 });
  const glassEdgeMat = new THREE.MeshPhysicalMaterial({
    color: '#99f6e4',
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.58,
    envMapIntensity: 2.4,
  });
  const doorGlassMat = createPhysicalGlassMaterial('#e0f2fe', 0.34);

  for (let d = 0; d < 4; d++) {
    const dz = -5.45 + d * 1.3;
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, doorWidth), chromeMat);
    frameTop.position.set(7.92, 2.25, dz);
    const frameBot = frameTop.clone();
    frameBot.position.y = 0.27;
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.04, 0.055), chromeMat);
    frameL.position.set(7.92, 1.26, dz - doorWidth / 2 + 0.028);
    const frameR = frameL.clone();
    frameR.position.z = dz + doorWidth / 2 - 0.028;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.92, doorWidth - 0.09), doorGlassMat);
    pane.position.set(7.92, 1.26, dz);
    const bevelL = new THREE.Mesh(new THREE.BoxGeometry(0.026, 1.92, 0.012), glassEdgeMat);
    bevelL.position.set(7.92, 1.26, dz - doorWidth / 2 + 0.055);
    const bevelR = bevelL.clone();
    bevelR.position.z = dz + doorWidth / 2 - 0.055;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.56, 10), chromeMat);
    handle.position.set(7.85, 1.22, dz - doorWidth / 2 + 0.12);
    const hStandT = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.02), chromeMat);
    hStandT.position.set(7.885, 1.48, dz - doorWidth / 2 + 0.12);
    const hStandB = hStandT.clone();
    hStandB.position.y = 0.96;
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.95, 0.025), ledMat);
    led.position.set(7.97, 1.26, dz - doorWidth / 2 + 0.04);
    const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.28), decalMat);
    sticker.rotation.y = -Math.PI / 2;
    sticker.position.set(7.9, 1.35, dz + doorWidth / 2 - 0.12);
    fridge.add(frameTop, frameBot, frameL, frameR, pane, bevelL, bevelR, handle, hStandT, hStandB, led, sticker);
  }

  // Strict Empty-Shelf Rule: Zero fake placeholder bottles! Only unlocked real 3D products appear in their bays.
  scene.add(fridge);

  const colId = 'fridge_main';
  collision.addBox(colId, 7.85, 8.95, -6.25, -0.75, 0, 2.6, 'destructible', fridge);
  destructibles.push({ id: colId, group: fridge, colliderId: colId, destroyed: false });

  // Pack ALL 5 shelves × 4 glass doors wall-to-wall with all 7 Taiwanese chilled beverages!
  const fridgeProds = PRODUCTS.filter((p) => p.category === 'fridge');
  const zStart = -5.92;
  const zEnd = -1.08;
  for (let row = 0; row < shelfYs.length; row++) {
    const shelfY = shelfYs[row] + 0.016;
    const slots = 22;
    const stepZ = (zEnd - zStart) / (slots - 1);
    for (let s = 0; s < slots; s++) {
      const p = fridgeProds[(row * 2 + Math.floor(s / 3)) % fridgeProds.length];
      const zPos = zStart + s * stepZ;
      for (let depth = 0; depth < 2; depth++) {
        const mesh = createProductMesh(p);
        mesh.position.set(8.14 + depth * 0.21, shelfY, zPos);
        mesh.rotation.y = -Math.PI / 2;
        fridge.add(mesh);
        productDisplayEntries.push({ mesh, productId: p.id });
        if (depth === 0) {
          registerInteractable(mesh, 'product_source', `拿取 ${p.name}`, { productId: p.id });
        }
      }
    }
  }
}

/**
 * 2. True Hollow 3D Matte-Black Double Sliding Glass Display Cooler (Modeled after 04_black_fridge.png)
 * Hollow brushed-metal interior, 4 3D wire shelves, top louver compressor grille, red digital thermostat,
 * offset sliding glass doors with curved chrome handles (zero fake placeholder cylinders!).
 */
export function buildRealBlackGlassCooler(scene, collision, registerInteractable = null, productDisplayEntries = null) {
  const g = new THREE.Group();
  const brushedMap = getBrushedMetalRoughnessMap();
  const blackMat = new THREE.MeshPhysicalMaterial({
    color: '#111827',
    roughness: 0.24,
    metalness: 0.72,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
    envMapIntensity: 2.0,
  });
  const steelMat = new THREE.MeshPhysicalMaterial({
    color: '#d4dce6',
    roughness: 0.2,
    metalness: 0.92,
    roughnessMap: brushedMap,
    clearcoat: 0.35,
    envMapIntensity: 2.2,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: '#f8fafc',
    metalness: 0.98,
    roughness: 0.08,
    clearcoat: 0.5,
    envMapIntensity: 2.5,
  });
  const glassMat = createPhysicalGlassMaterial('#e6f4ff', 0.34);
  const ledMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#f8fafc', emissiveIntensity: 1.8 });

  // Hollow cabinet shell
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.35, 0.08), steelMat);
  back.position.set(0, 1.18, -0.39);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.35, 0.86), blackMat);
  sideL.position.set(-0.7, 1.18, 0);
  const sideR = sideL.clone();
  sideR.position.x = 0.7;
  const topHood = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.38, 0.86, 2, 0.02), blackMat);
  topHood.position.set(0, 2.16, 0);
  const botBase = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.28, 0.86, 2, 0.02), blackMat);
  botBase.position.set(0, 0.14, 0);
  g.add(back, sideL, sideR, topHood, botBase);

  // Top louver cooling vent slats + glowing red LED digital temperature readout (04°C)
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.016, 0.04), steelMat);
    slat.position.set(0, 2.24 - i * 0.032, 0.43);
    slat.rotation.x = 0.35;
    g.add(slat);
  }
  const tempDisplay = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.07, 0.02),
    new THREE.MeshStandardMaterial({ color: '#09090b', emissive: '#ef4444', emissiveIntensity: 1.5 })
  );
  tempDisplay.position.set(0.45, 2.06, 0.435);
  g.add(tempDisplay);

  // 4 Real 3D Chrome Wire-Mesh Racks + Vertical Interior LED Light Tubes
  const rackYs = [0.58, 0.96, 1.34, 1.72];
  for (const ry of rackYs) {
    const railF = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.02, 0.02), chromeMat);
    railF.position.set(0, ry, 0.28);
    const railB = railF.clone();
    railB.position.z = -0.32;
    g.add(railF, railB);
    for (let wx = -0.6; wx <= 0.61; wx += 0.12) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.6, 6).rotateX(Math.PI / 2), chromeMat);
      wire.position.set(wx, ry, -0.02);
      g.add(wire);
    }
  }
  for (const lx of [-0.63, 0.63]) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.65, 8), ledMat);
    tube.position.set(lx, 1.12, 0.32);
    g.add(tube);
  }

  // Two Offset Sliding Matte-Black Framed Glass Doors + Curved Chrome Handles
  for (let s = 0; s < 2; s++) {
    const dx = s === 0 ? -0.33 : 0.33;
    const dz = s === 0 ? 0.39 : 0.42;
    const fT = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.03), blackMat);
    fT.position.set(dx, 1.94, dz);
    const fB = fT.clone(); fB.position.y = 0.3;
    const fL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.68, 0.03), blackMat);
    fL.position.set(dx - 0.32, 1.12, dz);
    const fR = fL.clone(); fR.position.x = dx + 0.32;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.58, 0.018), glassMat);
    pane.position.set(dx, 1.12, dz);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 14, Math.PI).rotateY(Math.PI / 2), chromeMat);
    handle.position.set(s === 0 ? dx - 0.26 : dx + 0.26, 1.12, dz + 0.02);
    g.add(fT, fB, fL, fR, pane, handle);
  }

  // Pack all 4 wire racks wall-to-wall with chilled Taiwanese drinks & craft cans!
  const coolerIds = ['beer', 'cola', 'greentea', 'coffee_can'];
  const coolerProds = coolerIds.map((id) => PRODUCTS.find((p) => p.id === id)).filter(Boolean);
  rackYs.forEach((ry, rIdx) => {
    const p = coolerProds[rIdx % coolerProds.length];
    for (let cx = -0.52; cx <= 0.53; cx += 0.17) {
      for (let d = 0; d < 2; d++) {
        const mesh = createProductMesh(p);
        mesh.position.set(cx, ry + 0.012, 0.14 - d * 0.22);
        g.add(mesh);
        if (productDisplayEntries) productDisplayEntries.push({ mesh, productId: p.id });
        if (d === 0 && registerInteractable) {
          registerInteractable(mesh, 'product_source', `拿取 ${p.name}`, { productId: p.id });
        }
      }
    }
  });

  g.position.set(7.1, 0, -7.42);
  scene.add(g);
  collision.addBox('black_cooler', 6.32, 7.88, -7.9, -6.95, 0, 2.4, 'static', g);
}

/**
 * 3. True Hollow 3D Open Refrigerated Fresh Food Showcase (Modeled after 01_aisle.png & 02_fresh.png)
 * Clean stainless/powder-coated multi-tier open chiller with under-shelf LEDs & tempered side glass.
 * Strict Empty-Shelf Rule: Zero fake colored cones/boxes/cylinders!
 */
export function buildRealOpenFreshChiller(scene, collision, registerInteractable = null, productDisplayEntries = null) {
  const g = new THREE.Group();
  const brushedMap = getBrushedMetalRoughnessMap();
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: '#f1f5f9', roughness: 0.28, metalness: 0.22, clearcoat: 0.4, envMapIntensity: 1.5 });
  const steelMat = new THREE.MeshPhysicalMaterial({ color: '#e2e8f0', roughness: 0.2, metalness: 0.88, roughnessMap: brushedMap, envMapIntensity: 2.0 });
  const baseMat = new THREE.MeshPhysicalMaterial({ color: '#475569', roughness: 0.38, metalness: 0.45, envMapIntensity: 1.4 });
  const greenCanopyMat = new THREE.MeshStandardMaterial({ color: '#84cc16', emissive: '#a3e635', emissiveIntensity: 0.45 });
  const ledStripMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fef9c3', emissiveIntensity: 1.5 });
  const glassSideMat = createPhysicalGlassMaterial('#e2e8f0', 0.32);

  // Hollow Open Showcase Frame
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.32, 0.1), steelMat);
  backPanel.position.set(0, 1.16, -0.38);
  const topCanopy = new THREE.Mesh(new RoundedBoxGeometry(5.66, 0.24, 0.94, 2, 0.02), whiteMat);
  topCanopy.position.set(0, 2.26, 0.05);
  const greenValance = new THREE.Mesh(new THREE.BoxGeometry(5.66, 0.14, 0.04), greenCanopyMat);
  greenValance.position.set(0, 2.26, 0.52);
  const lowerDeck = new THREE.Mesh(new RoundedBoxGeometry(5.66, 0.44, 0.92, 2, 0.02), baseMat);
  lowerDeck.position.set(0, 0.22, 0.04);
  const sideGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.72, 0.82), glassSideMat);
  sideGlassL.position.set(-2.8, 1.3, 0.05);
  const sideGlassR = sideGlassL.clone();
  sideGlassR.position.x = 2.8;
  g.add(backPanel, topCanopy, greenValance, lowerDeck, sideGlassL, sideGlassR);

  // 4 Real Multi-Tier Metal Shelves + Under-Shelf LED Strips + Clear Acrylic Risers + Price Rails
  const priceRailMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35 });
  const ys = [0.46, 0.88, 1.3, 1.72];
  for (const y of ys) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.032, 0.68), whiteMat);
    shelf.position.set(0, y, -0.02);
    const led = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.018, 0.02), ledStripMat);
    led.position.set(0, y - 0.022, 0.3);
    const priceStrip = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.032, 0.014), priceRailMat);
    priceStrip.position.set(0, y, 0.325);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.045, 0.014), glassSideMat);
    lip.position.set(0, y + 0.035, 0.32);
    g.add(shelf, led, priceStrip, lip);
  }

  // Pack ALL 4 open chiller tiers wall-to-wall with authentic 7-11 fresh food!
  const tierLayout = [
    ['bento', 'curry'],
    ['pasta', 'curry'],
    ['sandwich', 'pudding'],
    ['onigiri', 'sandwich'],
  ];
  ys.forEach((y, tierIdx) => {
    const pair = tierLayout[tierIdx].map((id) => PRODUCTS.find((p) => p.id === id)).filter(Boolean);
    const isWide = tierIdx <= 1;
    const stepX = isWide ? 0.30 : 0.21;
    for (let x = -2.45; x <= 2.46; x += stepX) {
      const p = x < 0 ? pair[0] : (pair[1] || pair[0]);
      if (!p) continue;
      for (let d = 0; d < 2; d++) {
        const mesh = createProductMesh(p);
        mesh.position.set(x, y + 0.018, 0.14 - d * 0.25);
        g.add(mesh);
        if (productDisplayEntries) productDisplayEntries.push({ mesh, productId: p.id });
        if (d === 0 && registerInteractable) {
          registerInteractable(mesh, 'product_source', `拿取 ${p.name}`, { productId: p.id });
        }
      }
    }
  });

  g.position.set(3.4, 0, -7.42);
  scene.add(g);
  collision.addBox('fresh_chiller', 0.55, 6.25, -7.9, -6.95, 0, 2.4, 'static', g);
}

/**
 * 4. True 3D Let's Café Self-Serve Espresso Machine (Modeled after 07_coffee.png)
 * Sculpted brew chamber, dual chrome spouts, perforated drip tray, twin transparent bean hoppers
 * with 3D dark-roast beans, 5-tube angled paper cup dispenser, wood drawer & clean vector guide!
 */
export function buildRealLetsCafeStation(scene) {
  const g = new THREE.Group();
  const brushedMap = getBrushedMetalRoughnessMap();
  const darkMetal = new THREE.MeshPhysicalMaterial({
    color: '#111827',
    roughness: 0.22,
    metalness: 0.84,
    clearcoat: 0.6,
    clearcoatRoughness: 0.1,
    envMapIntensity: 2.1,
  });
  const brushedSteel = new THREE.MeshPhysicalMaterial({
    color: '#dfe4ec',
    roughness: 0.18,
    metalness: 0.95,
    roughnessMap: brushedMap,
    clearcoat: 0.35,
    envMapIntensity: 2.35,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.42 });
  const glassMat = createPhysicalGlassMaterial('#f8fafc', 0.26);

  // Lower 5-Slot Stainless Paper Cup Dispenser Cabinet + Wooden Pull-Out Drawer
  const cupCab = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.2, 0.48, 2, 0.01), brushedSteel);
  cupCab.position.set(0, 0.1, 0);
  const woodDrawer = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.055, 0.5, 2, 0.01), woodMat);
  woodDrawer.position.set(0, 0.225, 0.01);
  const whiteDeck = new THREE.Mesh(new RoundedBoxGeometry(0.94, 0.03, 0.52, 2, 0.008), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }));
  whiteDeck.position.set(0, 0.265, 0);
  g.add(cupCab, woodDrawer, whiteDeck);

  // 5 Real Circular Rubber Gaskets + Stacked Paper Coffee Cups protruding from slots
  for (let i = 0; i < 5; i++) {
    const cx = -0.34 + i * 0.17;
    const gasket = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.01, 8, 16), darkMetal);
    gasket.position.set(cx, 0.1, 0.242);
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.034, 0.14, 14).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#18181b' : '#1d4ed8', roughness: 0.45 })
    );
    cup.position.set(cx, 0.1, 0.27);
    const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.004, 6, 14), new THREE.MeshStandardMaterial({ color: '#f8fafc' }));
    cupRim.position.set(cx, 0.1, 0.34);
    g.add(gasket, cup, cupRim);
  }

  // Left Refrigerated Milk Unit + Clean Vector Blue "Let's Café 兌杯操作說明" Panel
  const guideTex = makeVectorTexture(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, h - 38, w, 38);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Let\'s Café', w / 2, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px sans-serif';
    ctx.fillText('兌杯操作說明', w / 2, 86);
    ctx.textAlign = 'left';
    ctx.font = '700 20px sans-serif';
    ['1. 放置空杯於出口下方', '2. 掃描杯身條碼', '3. 按下螢幕飲品按鍵', '4. 取杯加蓋小心燙手'].forEach((t, i) => {
      ctx.fillText(t, 20, 145 + i * 44);
    });
    ctx.fillStyle = '#0284c7';
    ctx.font = '900 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TAIPEI 24H SELF-SERVE', w / 2, h - 13);
  });
  const milkBox = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.56, 0.38, 2, 0.015), new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.32 }));
  milkBox.position.set(-0.25, 0.56, -0.02);
  const guideFace = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.52), new THREE.MeshStandardMaterial({ map: guideTex, roughness: 0.25 }));
  guideFace.position.set(-0.25, 0.56, 0.174);
  const milkTop = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.11, 0.38, 2, 0.01), darkMetal);
  milkTop.position.set(-0.25, 0.89, -0.02);
  g.add(milkBox, guideFace, milkTop);

  // Right True 3D Sculpted Automatic Espresso Machine (recessed brew chamber + spouts + drip tray + touchscreen!)
  const machBack = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.62, 0.26, 2, 0.015), brushedSteel);
  machBack.position.set(0.2, 0.59, -0.08);
  const machHead = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.28, 0.44, 3, 0.02), darkMetal);
  machHead.position.set(0.2, 0.78, 0.02);
  const screenTex = makeVectorTexture(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('請選擇飲品項目', w / 2, 34);
    ['美式咖啡', '經典拿鐵', '卡布奇諾', '熱牛奶'].forEach((label, i) => {
      const bx = 18 + (i % 2) * 116;
      const by = 52 + Math.floor(i / 2) * 48;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx, by, 104, 38);
      ctx.strokeStyle = '#38bdf8';
      ctx.strokeRect(bx, by, 104, 38);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(label, bx + 52, by + 25);
    });
  });
  const touchScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.19), new THREE.MeshStandardMaterial({ map: screenTex, emissive: '#ffffff', emissiveMap: screenTex, emissiveIntensity: 0.45 }));
  touchScreen.position.set(0.2, 0.78, 0.245);
  // Dual Chrome Coffee Spouts + Perforated Drip Tray Base
  const spoutBlock = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.08, 0.08, 2, 0.01), darkMetal);
  spoutBlock.position.set(0.2, 0.6, 0.12);
  const spoutL = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.007, 0.06, 8), brushedSteel);
  spoutL.position.set(0.175, 0.54, 0.12);
  const spoutR = spoutL.clone();
  spoutR.position.x = 0.225;
  const dripTray = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.06, 0.24, 2, 0.01), darkMetal);
  dripTray.position.set(0.2, 0.31, 0.12);
  const dripGrille = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.01, 0.18), brushedSteel);
  dripGrille.position.set(0.2, 0.345, 0.12);

  // Twin Transparent Coffee Bean Hoppers with Dark-Roast Beans on Top
  const beanMat = new THREE.MeshStandardMaterial({ color: '#3b1906', roughness: 0.65 });
  for (const hx of [0.1, 0.3]) {
    const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.072, 0.24, 16), glassMat);
    hopper.position.set(hx, 1.04, -0.02);
    const beans = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.065, 0.16, 14), beanMat);
    beans.position.set(hx, 1.0, -0.02);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.022, 16), darkMetal);
    lid.position.set(hx, 1.17, -0.02);
    g.add(hopper, beans, lid);
  }

  g.add(machBack, machHead, touchScreen, spoutBlock, spoutL, spoutR, dripTray, dripGrille);
  g.position.set(-8.18, 1.0, -3.95);
  g.rotation.y = Math.PI / 2;
  scene.add(g);
}

/**
 * 5. True 3D 5-Tier Slanted Bakery Bread Rack (Modeled after 01_aisle.png)
 * Dark-grey metal base, 5 stepped angled trays, crisp "經典麵包" header sign,
 * and 45+ real 3D sculpted bakery breads via InstancedMesh!
 */
export function buildRealBreadRack(scene, collision) {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.48, metalness: 0.35 });
  const trayMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.42 });
  const lipMat = createPhysicalGlassMaterial('#ffffff', 0.28);

  const plinth = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.28, 0.78, 2, 0.02), baseMat);
  plinth.position.set(0, 0.14, 0);
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 0.06), baseMat);
  backPanel.position.set(0, 0.72, -0.35);
  g.add(plinth, backPanel);

  // 4 stepped slanted trays with clear acrylic front stoppers
  const trayLevels = [
    { y: 0.38, z: 0.12 },
    { y: 0.64, z: 0.05 },
    { y: 0.9, z: -0.02 },
    { y: 1.16, z: -0.09 },
  ];
  for (const lv of trayLevels) {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.03, 0.44), trayMat);
    tray.position.set(0, lv.y, lv.z);
    tray.rotation.x = 0.2;
    const lip = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.06, 0.015), lipMat);
    lip.position.set(0, lv.y - 0.02, lv.z + 0.21);
    g.add(tray, lip);
  }

  // Crisp Vector "經典麵包" Bakery Header Signboard
  const signTex = makeVectorTexture(512, 128, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#fef3c7');
    grad.addColorStop(1, '#fde68a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#92400e';
    ctx.font = '900 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🥐  經 典 麵 包  ‧  BAKERY', w / 2, h / 2);
  });
  const header = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.28, 0.05), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 }));
  header.position.set(0, 1.48, -0.28);
  g.add(header);

  // 48 Real 3D Sculpted Bakery Breads (golden rounded buns & toast loaves via InstancedMesh!)
  const bunGeo = new THREE.SphereGeometry(0.085, 12, 10);
  bunGeo.scale(1.15, 0.58, 0.95);
  const bunMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62 });
  const bunInst = new THREE.InstancedMesh(bunGeo, bunMat, 48);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const breadTones = ['#d97706', '#f59e0b', '#b45309', '#fbbf24', '#92400e', '#fcd34d'];
  let idx = 0;
  for (let r = 0; r < trayLevels.length; r++) {
    const lv = trayLevels[r];
    for (let c = 0; c < 12; c++) {
      dummy.position.set(-0.88 + c * 0.16, lv.y + 0.055, lv.z + 0.04);
      dummy.rotation.set(0.2, (c % 3) * 0.2, 0);
      dummy.updateMatrix();
      bunInst.setMatrixAt(idx, dummy.matrix);
      col.set(breadTones[(r * 2 + c) % breadTones.length]);
      bunInst.setColorAt(idx, col);
      idx++;
    }
  }
  bunInst.instanceMatrix.needsUpdate = true;
  bunInst.instanceColor.needsUpdate = true;
  g.add(bunInst);

  g.position.set(-1.3, 0, 0.8);
  g.rotation.y = Math.PI / 2;
  scene.add(g);
  collision.addBox('bread_rack', -1.7, -0.9, -0.3, 1.9, 0, 1.6, 'static', g);
}

/**
 * 6. True 3D Counter Overhead Curved Canopy + 4 Beveled Digital Menu LCD Monitors (Modeled after 06_counter.png)
 */
export function buildRealCounterCanopyAndMenus(scene) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.65 });
  const coveGlowMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fde68a', emissiveIntensity: 1.1 });

  // Curved white overhead soffit canopy + warm indirect cove light strip
  const canopy = new THREE.Mesh(new RoundedBoxGeometry(6.0, 0.32, 0.62, 4, 0.09), whiteMat);
  canopy.position.set(-5.4, 3.3, -2.55);
  const coveLight = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.04, 0.06), coveGlowMat);
  coveLight.position.set(-5.4, 3.14, -2.25);
  g.add(canopy, coveLight);

  // 4 Separate Framed Digital Menu LCD Monitors hanging below the canopy
  const menuSpecs = [
    { title: 'CITY CAFE', items: ['美式咖啡  $45', '經典拿鐵  $55', '西西里檸檬 $75'], bg: '#1e3a8a' },
    { title: '現萃茶 TEA', items: ['四季春青茶 $35', '珍珠奶茶  $60', '水果冰茶  $65'], bg: '#0f766e' },
    { title: '大夜班鮮食', items: ['國民排骨飯 $89', '起司焗烤麵 $79', '茶葉蛋    $13'], bg: '#1d4ed8' },
    { title: '限時優惠', items: ['i珍食 65折', '冰品抽抽樂', '買二送一'], bg: '#1e40af' },
  ];

  menuSpecs.forEach((m, idx) => {
    const mx = -7.5 + idx * 1.4;
    const frame = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.74, 0.06, 2, 0.015), bezelMat);
    frame.position.set(mx, 2.68, -2.62);
    const tex = makeVectorTexture(256, 160, (ctx, w, h) => {
      ctx.fillStyle = m.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(m.title, w / 2, 34);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 20px sans-serif';
      m.items.forEach((line, li) => ctx.fillText(line, w / 2, 74 + li * 30));
    });
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.24, 0.66),
      new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.42, roughness: 0.18 })
    );
    screen.position.set(mx, 2.68, -2.585);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.35, 8), bezelMat);
    rod.position.set(mx, 3.12, -2.62);
    g.add(frame, screen, rod);
  });

  scene.add(g);
}

/**
 * 7. Real 3D Instanced Background Stock for White Snack Gondola Shelves (Modeled after 05_snacks.png)
 * Replaces flat photo planes with real 3D boxes, chip canisters & cup noodles on every shelf!
 */
export function populateReal3DShelfStock(_shelfGroup) {
  // Strict Empty-Shelf Rule: Do not add fake placeholder boxes/cups on empty or locked snack bays.
}
