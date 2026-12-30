import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createGreenSidewalkTexture,
  createRoadTexture,
  createRoadRoughnessMap,
  createNeonSignTexture,
  createHorizontalShopSignTexture,
  createStreetNameSignTexture,
  createTaipeiBuildingTexture,
  createShutterTexture,
  createLicensePlateTexture,
} from '../core/textures.js';

export class StreetBuilder {
  constructor(scene, collision) {
    this.scene = scene;
    this.collision = collision;
    this.crosswalkBounds = { minX: -2.6, maxX: 2.6, minZ: 8.2, maxZ: 17.6 };
  }

  build() {
    // 1. Arcade floor (騎樓) Z in [3.0, 6.0]
    const arcadeMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.72 });
    const arcade = new THREE.Mesh(new THREE.PlaneGeometry(66, 3.2), arcadeMat);
    arcade.rotation.x = -Math.PI / 2;
    arcade.position.set(0, 0.005, 4.5);
    arcade.receiveShadow = true;
    this.scene.add(arcade);

    // Arcade roof overhang + pillars
    const overhang = new THREE.Mesh(new THREE.BoxGeometry(20, 0.35, 3.2), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 }));
    overhang.position.set(0, 3.9, 4.6);
    this.scene.add(overhang);

    const pillarMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.62 });
    for (const px of [-8.8, -4.5, 4.5, 8.8]) {
      const pillar = new THREE.Mesh(new RoundedBoxGeometry(0.48, 3.9, 0.48, 2, 0.04), pillarMat);
      pillar.position.set(px, 1.95, 5.8);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      this.scene.add(pillar);
      this.collision.addBox(`pillar_${px}`, px - 0.28, px + 0.28, 5.52, 6.08, 0, 3.9, 'pillar', pillar);
    }

    // 2. 1024p Taipei Green Painted Sidewalk (綠色標線型人行道)
    const greenSidewalk = new THREE.Mesh(
      new THREE.PlaneGeometry(66, 2.4),
      new THREE.MeshStandardMaterial({ map: createGreenSidewalkTexture(), roughness: 0.76 })
    );
    greenSidewalk.rotation.x = -Math.PI / 2;
    greenSidewalk.position.set(0, 0.014, 7.2);
    greenSidewalk.receiveShadow = true;
    this.scene.add(greenSidewalk);

    // Raised granite curbstones with red no-parking curb paint along both sides of the road
    const curbGranite = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.72 });
    const curbRed = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.62 });
    for (const cz of [8.42, 17.58]) {
      const curbL = new THREE.Mesh(new THREE.BoxGeometry(28, 0.13, 0.22), curbGranite);
      curbL.position.set(-16.8, 0.065, cz);
      const curbR = new THREE.Mesh(new THREE.BoxGeometry(28, 0.13, 0.22), curbGranite);
      curbR.position.set(16.8, 0.065, cz);
      const redTopL = new THREE.Mesh(new THREE.BoxGeometry(28, 0.025, 0.225), curbRed);
      redTopL.position.set(-16.8, 0.132, cz);
      const redTopR = redTopL.clone();
      redTopR.position.x = 16.8;
      this.scene.add(curbL, curbR, redTopL, redTopR);
    }

    // 3D Cast-Iron Roadside Storm Drain Grates (台北路邊鑄鐵水溝蓋)
    const grateMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.78, roughness: 0.36 });
    for (const gx of [-11.5, -5.8, 5.8, 11.5]) {
      for (const gz of [8.75, 17.25]) {
        const grate = new THREE.Group();
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.022, 0.36), grateMat);
        grate.add(frame);
        for (let b = -0.3; b <= 0.31; b += 0.075) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.026, 0.3), new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.85, roughness: 0.3 }));
          bar.position.x = b;
          grate.add(bar);
        }
        grate.position.set(gx, 0.018, gz);
        this.scene.add(grate);
      }
    }

    // 3. 2048p Wet-Sheen Taipei Night Asphalt Road (reflects neon signs & car lights like ray-tracing!)
    const roadMat = new THREE.MeshPhysicalMaterial({
      map: createRoadTexture(),
      roughnessMap: createRoadRoughnessMap(),
      roughness: 0.88,
      metalness: 0.12,
      clearcoat: 0.42,
      clearcoatRoughness: 0.28,
      envMapIntensity: 1.85,
    });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(66, 9.2), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.008, 13.0);
    road.receiveShadow = true;
    this.scene.add(road);

    // 4. Zebra Crosswalk (斑馬線) + Taiwanese Yellow Mesh No-Blocking Intersection Box (黃網線)
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.72 });
    for (let z = 9.0; z <= 17.0; z += 1.0) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.48), stripeMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(0, 0.022, z);
      this.scene.add(stripe);
    }

    // Yellow Mesh Box (黃網線) beside crosswalk
    const yellowLineMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.68 });
    const meshBox = new THREE.Group();
    const borderW = 5.4;
    const borderD = 7.4;
    const bTop = new THREE.Mesh(new THREE.PlaneGeometry(borderW, 0.14), yellowLineMat);
    bTop.position.set(0, 0, -borderD / 2);
    const bBot = bTop.clone(); bBot.position.z = borderD / 2;
    const bLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.14, borderD), yellowLineMat);
    bLeft.position.set(-borderW / 2, 0, 0);
    const bRight = bLeft.clone(); bRight.position.x = borderW / 2;
    meshBox.add(bTop, bBot, bLeft, bRight);
    for (let d = -2.2; d <= 2.21; d += 1.1) {
      const diag1 = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 4.6), yellowLineMat);
      diag1.rotation.z = Math.PI / 4;
      diag1.position.set(d * 0.75, 0, 0);
      const diag2 = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 4.6), yellowLineMat);
      diag2.rotation.z = -Math.PI / 4;
      diag2.position.set(d * 0.75, 0, 0);
      meshBox.add(diag1, diag2);
    }
    meshBox.rotation.x = -Math.PI / 2;
    meshBox.position.set(6.2, 0.02, 13.0);
    this.scene.add(meshBox);

    // Opposite-side sidewalk + 騎樓 floor beyond road
    const farSidewalk = new THREE.Mesh(new THREE.PlaneGeometry(66, 6.2), arcadeMat);
    farSidewalk.rotation.x = -Math.PI / 2;
    farSidewalk.position.set(0, 0.006, 20.6);
    farSidewalk.receiveShadow = true;
    this.scene.add(farSidewalk);

    // 5. Authentic Taipei Opposite-Side & Flanking Buildings (3D 騎樓柱 + 亮燈店面 + 橫招/直招 + 3D 冷氣室外機 + 頂樓水塔)
    this._buildTaipeiSkyline();

    // 6. Cantilever Traffic Light + 忠孝東路四段 Sign + Taipower Utility Box + YouBike + Scooters
    this._buildStreetProps();

    // 7. Streetlights along both sides of the street
    const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.72, roughness: 0.32 });
    const lampGlowMat = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 1.4 });
    for (const lx of [-14, -4, 6, 16]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.2, 12), poleMat);
      pole.position.set(lx, 3.1, 8.2);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.5), poleMat);
      arm.position.set(lx, 6.1, 8.9);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.7), lampGlowMat);
      lamp.position.set(lx, 6.02, 9.5);
      this.scene.add(pole, arm, lamp);

      const pl = new THREE.PointLight('#fde68a', 3.4, 17, 1.55);
      pl.position.set(lx, 5.7, 9.5);
      this.scene.add(pl);
    }
  }

  _buildStreetProps() {
    // Authentic Taipei Overhead Cantilever Traffic Light + Pedestrian Countdown + 忠孝東路四段 Road Name Sign
    const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.75, roughness: 0.32 });
    const tlPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 6.4, 14), poleMat);
    tlPole.position.set(3.2, 3.2, 8.3);
    const cantileverArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 5.2, 12).rotateX(Math.PI / 2), poleMat);
    cantileverArm.position.set(3.2, 6.15, 10.8);

    // Overhead horizontal 3-light signal box
    const ovBox = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.42, 1.24, 2, 0.04), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.38 }));
    ovBox.position.set(3.2, 5.85, 12.6);
    const ovRed = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.4 }));
    ovRed.position.set(3.02, 5.85, 12.22);
    const ovYel = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#facc15', emissiveIntensity: 0.3 }));
    ovYel.position.set(3.02, 5.85, 12.6);
    const ovGrn = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 2.0 }));
    ovGrn.position.set(3.02, 5.85, 12.98);

    // Taipei Green Street Name Signboard ("忠孝東路四段") mounted on cantilever arm
    const streetSignTex = createStreetNameSignTexture('忠孝東路四段', 'Sec. 4, Zhongxiao E. Rd.');
    const streetSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.48, 1.95),
      new THREE.MeshStandardMaterial({ map: streetSignTex, emissive: '#ffffff', emissiveMap: streetSignTex, emissiveIntensity: 0.25, roughness: 0.35 })
    );
    streetSign.position.set(3.2, 6.22, 10.1);

    // Lower pedestrian signal + green walking man countdown box
    const pedBox = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.72, 0.3, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 }));
    pedBox.position.set(3.2, 3.6, 8.48);
    const pedGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.28), new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 1.8 }));
    pedGlow.position.set(3.2, 3.44, 8.64);
    const pedTop = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.24), new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#facc15', emissiveIntensity: 1.4 }));
    pedTop.position.set(3.2, 3.76, 8.64);

    this.scene.add(tlPole, cantileverArm, ovBox, ovRed, ovYel, ovGrn, streetSign, pedBox, pedGlow, pedTop);

    // Classic Green Taiwan Power Utility Box (台電變電箱)
    const utilityBox = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.35, 0.75, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.55 }));
    utilityBox.position.set(-10.6, 0.68, 5.4);
    utilityBox.castShadow = true;
    this.scene.add(utilityBox);
    this.collision.addBox('taipower_box', -11.2, -10.0, 5.0, 5.8, 0, 1.4, 'static', utilityBox);

    // Sidewalk bollards
    const bollardMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.75 });
    const refMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#facc15', emissiveIntensity: 0.7 });
    for (const bx of [-3.4, 3.4]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.85, 10), bollardMat);
      b.position.set(bx, 0.425, 8.3);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.08, 10), refMat);
      ring.position.set(bx, 0.72, 8.3);
      this.scene.add(b, ring);
    }

    // Neighboring closed midnight shop rolling metal shutters (鐵捲門)
    const shutterMat = new THREE.MeshStandardMaterial({ map: createShutterTexture(), roughness: 0.45, metalness: 0.65 });
    for (const sx of [-13.5, 13.5]) {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.5, 0.14), shutterMat);
      shutter.position.set(sx, 1.75, 3.05);
      this.scene.add(shutter);
    }

    // Iconic Taipei YouBike 2.0 Station (微笑單車租借站)
    this._buildYouBikeStation(10.8, 6.9);

    // Parked Taiwanese Scooters along both our arcade AND the opposite-side arcade!
    this._buildParkedScooter(-7.1, 5.45, '#1e293b', 'MNB-7788', 0.12);
    this._buildParkedScooter(-5.9, 5.45, '#dc2626', 'EQT-6651', 0.12);
    this._buildParkedScooter(6.8, 5.45, '#f8fafc', 'NKL-9012', -0.1);
    this._buildParkedScooter(-9.5, 18.7, '#2563eb', 'KLP-3321', Math.PI + 0.14);
    this._buildParkedScooter(-8.2, 18.7, '#f8fafc', 'MRD-8812', Math.PI - 0.08);
    this._buildParkedScooter(4.8, 18.7, '#18181b', 'NQA-5190', Math.PI + 0.12);
    this._buildParkedScooter(6.1, 18.7, '#dc2626', 'EQA-2048', Math.PI);
  }

  _buildYouBikeStation(startX, z) {
    const ybYellow = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35, metalness: 0.25 });
    const ybWhite = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
    for (let i = 0; i < 3; i++) {
      const bx = startX + i * 1.15;
      const dock = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.85, 0.24, 2, 0.02), ybWhite);
      dock.position.set(bx, 0.42, z - 0.55);
      this.scene.add(dock);
      const bike = new THREE.Group();
      const wGeo = new THREE.TorusGeometry(0.28, 0.035, 8, 18);
      const wF = new THREE.Mesh(wGeo, darkMat); wF.position.set(0, 0.3, -0.45); wF.rotation.y = Math.PI / 2;
      const wR = new THREE.Mesh(wGeo, darkMat); wR.position.set(0, 0.3, 0.45); wR.rotation.y = Math.PI / 2;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.92), ybYellow); frame.position.set(0, 0.54, 0);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 8), ybWhite); stem.position.set(0, 0.72, -0.38);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8).rotateZ(Math.PI / 2), darkMat); bar.position.set(0, 1.02, -0.38);
      const basket = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.22, 0.24, 2, 0.02), ybYellow); basket.position.set(0, 0.86, -0.52);
      const seat = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.07, 0.24, 2, 0.02), darkMat); seat.position.set(0, 0.84, 0.26);
      bike.add(wF, wR, frame, stem, bar, basket, seat);
      bike.position.set(bx, 0, z + 0.15);
      this.scene.add(bike);
    }
    this.collision.addBox('youbike_station', startX - 0.5, startX + 2.8, z - 0.75, z + 0.75, 0, 1.1, 'static', null);
  }

  _buildParkedScooter(x, z, color, plate, rotY = 0.12) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.2, metalness: 0.48, clearcoat: 0.95, envMapIntensity: 1.8 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.82 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.9, roughness: 0.15 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.42, 1.28, 3, 0.08), bodyMat);
    body.position.set(0, 0.52, 0.1);
    const shield = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.72, 0.24, 3, 0.06), bodyMat);
    shield.position.set(0, 0.66, -0.56);
    shield.rotation.x = 0.2;
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.16, 0.76, 3, 0.06), darkMat);
    seat.position.set(0, 0.78, 0.2);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 8).rotateZ(Math.PI / 2), darkMat);
    handle.position.set(0, 1.06, -0.52);
    // Scooter side mirrors
    for (const mx of [-0.32, 0.32]) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), chromeMat);
      stem.position.set(mx, 1.14, -0.52);
      const mir = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.06, 0.025, 2, 0.01), darkMat);
      mir.position.set(mx, 1.23, -0.52);
      g.add(stem, mir);
    }
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 0.5 }));
    hl.position.set(0, 0.88, -0.68);
    const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 14).rotateZ(Math.PI / 2);
    const wf = new THREE.Mesh(wheelGeo, darkMat); wf.position.set(0, 0.22, -0.56);
    const wr = new THREE.Mesh(wheelGeo, darkMat); wr.position.set(0, 0.22, 0.54);
    const plateMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.14), new THREE.MeshStandardMaterial({ map: createLicensePlateTexture(plate) }));
    plateMesh.position.set(0, 0.42, 0.76);
    g.add(body, shield, seat, handle, hl, wf, wr, plateMesh);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    this.scene.add(g);
    this.collision.addBox(`scooter_${plate}`, x - 0.45, x + 0.45, z - 0.8, z + 0.8, 0, 1.1, 'static', g);
  }

  _buildACOutdoorUnit(x, y, z, rotY = 0) {
    const g = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.55, metalness: 0.2 });
    const fanMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.56, 0.34, 2, 0.02), boxMat);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 16).rotateX(Math.PI / 2), fanMat);
    fan.position.set(-0.14, 0, 0.165);
    const grille = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.015, 6, 16), boxMat);
    grille.position.set(-0.14, 0, 0.185);
    const bracketL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.42), new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.7 }));
    bracketL.position.set(-0.28, -0.3, -0.02);
    const bracketR = bracketL.clone(); bracketR.position.x = 0.28;
    g.add(body, fan, grille, bracketL, bracketR);
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    this.scene.add(g);
  }

  _buildTaipeiSkyline() {
    const bldgConfigs = [
      // Flanking buildings on our side
      { x: -16.5, z: -2.5, w: 12, h: 14, d: 11, color: '#475569', sign: '永和豆漿', hTitle: '永和豆漿大王', hSub: '24H 燒餅油條 ‧ 小籠包 ‧ 蛋餅', bg: '#7f1d1d', fg: '#fef08a', acc: '#f97316', opposite: false },
      { x: 16.5, z: -2.5, w: 12, h: 16, d: 11, color: '#52525b', sign: '手搖飲專門', hTitle: '五十嵐手搖飲', hSub: '四季春珍波椰 ‧ 鮮奶茶專門店', bg: '#064e3b', fg: '#fef08a', acc: '#10b981', opposite: false },
      // Opposite-side Taipei night street buildings with full 3D 騎樓 arcades, glowing 1F shopfronts, 橫招 & 直招!
      { x: -15.5, z: 24.5, w: 14, h: 18, d: 9, color: '#334155', sign: '大安藥局', hTitle: '大安中西藥局', hSub: '健保處方箋 ‧ 醫美保養 ‧ 夜間營業', bg: '#1e3a8a', fg: '#93c5fd', acc: '#38bdf8', shopGlow: '#e0f2fe', opposite: true },
      { x: 0, z: 24.5, w: 15, h: 20, d: 9, color: '#3f3f46', sign: '台北活網咖', hTitle: '台北活網咖 24H', hSub: 'RTX 5090 電競包廂 ‧ 泡麵代煮', bg: '#4c1d95', fg: '#f0abfc', acc: '#ec4899', shopGlow: '#f5d0fe', opposite: true },
      { x: 15.5, z: 24.5, w: 14, h: 16, d: 9, color: '#475569', sign: '阿明鹹酥雞', hTitle: '阿明深夜鹹酥雞', hSub: '現炸雞排 ‧ 甜不辣 ‧ 蒜片加爆', bg: '#7c2d12', fg: '#fef08a', acc: '#f59e0b', shopGlow: '#fef3c7', opposite: true },
    ];

    const steelMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.88, roughness: 0.18 });
    const bracketMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.8, roughness: 0.4 });
    const arcadeColMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.68 });

    bldgConfigs.forEach((b, idx) => {
      const facadeTex = createTaipeiBuildingTexture(b.color);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(b.w, b.h, b.d),
        new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.82 })
      );
      mesh.position.set(b.x, b.h / 2, b.z);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.collision.addBox(`bldg_${idx}`, b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2, 0, b.h, 'building', mesh);

      // Rooftop Stainless Steel Water Towers (台灣經典頂樓不鏽鋼水塔)
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.9, 16), steelMat);
      tank.position.set(b.x - 2.0, b.h + 1.15, b.z);
      const tankCap = new THREE.Mesh(new THREE.ConeGeometry(0.98, 0.42, 16), steelMat);
      tankCap.position.set(b.x - 2.0, b.h + 2.3, b.z);
      this.scene.add(tank, tankCap);

      const frontZ = b.opposite ? b.z - b.d / 2 : b.z + b.d / 2;
      const dir = b.opposite ? -1 : 1;

      // Multi-layer Horizontal Illuminated Shopfront Signboard (橫招)
      const hSignTex = createHorizontalShopSignTexture(b.hTitle, b.hSub, b.bg, b.fg, b.acc);
      const hSign = new THREE.Mesh(
        new THREE.BoxGeometry(b.w - 1.2, 1.55, 0.34),
        new THREE.MeshStandardMaterial({ map: hSignTex, emissive: '#ffffff', emissiveMap: hSignTex, emissiveIntensity: 0.72, roughness: 0.25 })
      );
      hSign.position.set(b.x, 4.35, frontZ + dir * 0.22);
      if (b.opposite) hSign.rotation.y = Math.PI;
      this.scene.add(hSign);

      // Projecting Vertical Illuminated Neon Signboard (直招) with Iron Brackets
      const vSignTex = createNeonSignTexture(b.sign, b.bg, b.fg);
      const vSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 4.8, 0.32),
        new THREE.MeshStandardMaterial({ map: vSignTex, emissive: '#ffffff', emissiveMap: vSignTex, emissiveIntensity: 0.85, roughness: 0.22 })
      );
      const vSignX = b.x + (b.x < 0 ? 3.8 : -3.8);
      vSign.position.set(vSignX, 8.1, frontZ + dir * 0.88);
      const brkTop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.9), bracketMat);
      brkTop.position.set(vSignX, 9.6, frontZ + dir * 0.42);
      const brkBot = brkTop.clone(); brkBot.position.y = 6.6;
      this.scene.add(vSign, brkTop, brkBot);

      // 3D Wall-Mounted AC Outdoor Units (冷氣室外機) on 2F & 3F facades
      for (const ay of [6.8, 10.4]) {
        this._buildACOutdoorUnit(b.x - 2.6, ay, frontZ + dir * 0.22, b.opposite ? Math.PI : 0);
        this._buildACOutdoorUnit(b.x + 1.8, ay, frontZ + dir * 0.22, b.opposite ? Math.PI : 0);
      }

      // Opposite-side 3D Recessed 騎樓 Arcade Columns + Glowing 1F Storefront Windows + Ceiling Downlights
      if (b.opposite) {
        const arcadeZ = frontZ - 1.55;
        const soffit = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.35, 1.8), new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.7 }));
        soffit.position.set(b.x, 3.65, frontZ - 0.85);
        this.scene.add(soffit);
        for (const cx of [b.x - b.w / 2 + 0.55, b.x, b.x + b.w / 2 - 0.55]) {
          const col = new THREE.Mesh(new RoundedBoxGeometry(0.55, 3.65, 0.55, 2, 0.04), arcadeColMat);
          col.position.set(cx, 1.825, arcadeZ);
          this.scene.add(col);
        }
        // Glowing 1F glass storefront panel inside the arcade
        const shopWin = new THREE.Mesh(
          new THREE.PlaneGeometry(b.w - 1.4, 2.8),
          new THREE.MeshStandardMaterial({ color: b.shopGlow, emissive: b.shopGlow, emissiveIntensity: 0.58, roughness: 0.2 })
        );
        shopWin.position.set(b.x, 1.65, frontZ - 0.04);
        shopWin.rotation.y = Math.PI;
        this.scene.add(shopWin);
        // Warm arcade downlight fixtures
        for (const lx of [b.x - 3.2, b.x + 3.2]) {
          const dl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12), new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fde68a', emissiveIntensity: 1.5 }));
          dl.position.set(lx, 3.46, frontZ - 0.85);
          this.scene.add(dl);
        }
      }
    });
  }

  isOnCrosswalk(pos) {
    const b = this.crosswalkBounds;
    return pos.x >= b.minX && pos.x <= b.maxX && pos.z >= b.minZ && pos.z <= b.maxZ;
  }

  isOnRoad(pos) {
    return pos.z >= 8.4 && pos.z <= 17.6;
  }
}
