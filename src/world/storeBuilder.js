import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createStoreFloorTexture,
  createStoreFloorRoughnessMap,
  createStoreFloorBumpMap,
  createCeilingTexture,
  createCeilingBumpMap,
  createStoreSignTexture,
  createPosScreenTexture,
  createPosKeypadTexture,
  createEasyCardReaderTexture,
  createHiCafeMenuTexture,
  createIbonTopBannerTexture,
  createIbonScreenTexture,
  createTeaEggPotWrapTexture,
  createTeaEggShellTexture,
  getBrushedMetalRoughnessMap,
  createWelcomeMatTexture,
  createStorePosterTexture,
  createAisleSignTexture,
  createHelloWallTexture,
} from '../core/textures.js';
import { PRODUCTS, WEAPONS } from '../core/config.js';
import { createProductMesh, createScannerMesh, createWeaponMesh, createPhysicalGlassMaterial } from './propFactory.js';
import {
  buildRealBeverageFridge,
  buildRealBlackGlassCooler,
  buildRealOpenFreshChiller,
  buildRealLetsCafeStation,
  buildRealCounterCanopyAndMenus,
  populateReal3DShelfStock,
} from './realisticFixtures.js';

export class StoreBuilder {
  constructor(scene, collision) {
    this.scene = scene;
    this.collision = collision;
    this.interactables = [];
    this.destructibles = [];
    this.productDisplayEntries = []; // { mesh, productId } -> visibility controlled by unlockedProducts!
    this.weaponRackSlots = [];
    this.doors = { left: null, right: null, openAmount: 0 };
    this.cashDrawer = null;
    this.cashDrawerOpen = false;
    this.scannerWorldMesh = null;
    // Solidly resting ON the checkout countertop (counter top is y=1.025, z in [-3.14, -2.16])
    this.scannerCradlePos = new THREE.Vector3(-4.22, 1.05, -2.84);
    this.counterCheckoutPos = new THREE.Vector3(-4.2, 1.05, -2.6);
    this.placeableGroups = [];
    this.seatingGroup = null;
    this.magazineGroup = null;
    this.extraShelves = {};
    this.seatPositions = [];
    this.hotdogMeshes = [];
  }

  build(unlockedProducts = new Set()) {
    // 1024p Glossy White Convenience Store Porcelain Tile Floor with roughnessMap + physical grout bumpMap!
    const floorMat = new THREE.MeshPhysicalMaterial({
      map: createStoreFloorTexture(),
      roughnessMap: createStoreFloorRoughnessMap(),
      bumpMap: createStoreFloorBumpMap(),
      bumpScale: 0.014,
      roughness: 0.82,
      metalness: 0.1,
      clearcoat: 0.85,
      clearcoatRoughness: 0.07,
      envMapIntensity: 2.2,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 11), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0.01, -2.5);
    floor.receiveShadow = true;
    this.scene.add(floor);

    const welcomeMat = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.2),
      new THREE.MeshStandardMaterial({ map: createWelcomeMatTexture(), roughness: 0.9 })
    );
    welcomeMat.rotation.x = -Math.PI / 2;
    welcomeMat.position.set(0, 0.02, 2.2);
    this.scene.add(welcomeMat);

    // 1024p Taiwanese T-bar acoustic drop ceiling with physical T-bar bumpMap + 3D recessed LED troffers + AC cassettes + sprinklers
    const ceilMat = new THREE.MeshStandardMaterial({
      map: createCeilingTexture(),
      bumpMap: createCeilingBumpMap(),
      bumpScale: 0.022,
      roughness: 0.86,
    });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(18, 11), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 3.9, -2.5);
    this.scene.add(ceiling);

    const trofferFrameMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.72, roughness: 0.25 });
    const lightPanelMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e0f2fe', emissiveIntensity: 0.75 });
    for (let x = -6; x <= 6; x += 4) {
      for (let z = -6; z <= 1; z += 3.5) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.04, 0.62), trofferFrameMat);
        frame.position.set(x, 3.88, z);
        const panel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.025, 0.5), lightPanelMat);
        panel.position.set(x, 3.865, z);
        const bar1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.015, 0.02), trofferFrameMat);
        bar1.position.set(x, 3.852, z - 0.14);
        const bar2 = bar1.clone();
        bar2.position.z = z + 0.14;
        this.scene.add(frame, panel, bar1, bar2);
      }
    }

    // 2x 4-Way Recessed Commercial Ceiling AC Cassettes (台灣超商白色四方吹嵌入型冷氣)
    const acWhite = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.35 });
    const acVent = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 });
    for (const [ax, az] of [[-2.0, -0.8], [3.6, -4.2]]) {
      const ac = new THREE.Group();
      const body = new THREE.Mesh(new RoundedBoxGeometry(1.05, 0.08, 1.05, 2, 0.02), acWhite);
      const centerGrille = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.02, 0.56), acVent);
      centerGrille.position.y = -0.04;
      ac.add(body, centerGrille);
      for (const [vx, vz, rot] of [[0, 0.42, 0], [0, -0.42, 0], [0.42, 0, Math.PI / 2], [-0.42, 0, Math.PI / 2]]) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.022, 0.09), acVent);
        louver.position.set(vx, -0.042, vz);
        louver.rotation.y = rot;
        ac.add(louver);
      }
      ac.position.set(ax, 3.86, az);
      this.scene.add(ac);
    }

    // Ceiling Fire Sprinklers & 3x Security CCTV Dome Cameras
    const brassMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.2 });
    for (const [sx, sz] of [[-4, -4], [0, -4], [4, -4], [-4, 0.5], [4, 0.5]]) {
      const spr = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.015, 0.07, 10), brassMat);
      spr.position.set(sx, 3.865, sz);
      this.scene.add(spr);
    }
    for (const [cx, cz] of [[-7.2, -5.8], [6.5, 1.5]]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 14), acWhite);
      base.position.set(cx, 3.86, cz);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), new THREE.MeshStandardMaterial({ color: '#020617', roughness: 0.08, metalness: 0.85 }));
      dome.position.set(cx, 3.81, cz);
      this.scene.add(base, dome);
    }

    // Balanced Taiwanese convenience store lighting (no 6-face PointLight cubemap shadow -> locked 60fps!)
    const storeLight1 = new THREE.PointLight('#fffbeb', 3.2, 18, 1.5);
    storeLight1.position.set(-4, 3.4, -2.5);
    this.scene.add(storeLight1);

    const storeLight2 = new THREE.PointLight('#f0f9ff', 2.8, 18, 1.5);
    storeLight2.position.set(4, 3.4, -2.5);
    this.scene.add(storeLight2);

    // Walls with clean dark baseboard kickplate trim
    const wallMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85 });
    this._addWall('wall_back', 0, 1.95, -8.0, 18.2, 4.0, 0.25, wallMat);
    this._addWall('wall_left', -9.0, 1.95, -2.5, 0.25, 4.0, 11.2, wallMat);
    this._addWall('wall_right', 9.0, 1.95, -2.5, 0.25, 4.0, 11.2, wallMat);

    // Front glass wall with high-reflection physical glass + aluminum extrusion mullions
    const glassMat = createPhysicalGlassMaterial('#e6f4ff', 0.30);
    const frameMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.28, metalness: 0.78 });

    this._addWall('wall_front_l', -5.25, 1.95, 3.0, 7.5, 3.9, 0.12, glassMat);
    this._addWall('wall_front_r', 5.25, 1.95, 3.0, 7.5, 3.9, 0.12, glassMat);
    for (const mx of [-8.9, -6.4, -3.9, -1.55, 1.55, 3.9, 6.4, 8.9]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.9, 0.18), frameMat);
      mullion.position.set(mx, 1.95, 3.0);
      this.scene.add(mullion);
    }
    for (const bx of [-5.25, 5.25]) {
      const kick = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.24, 0.18), frameMat);
      kick.position.set(bx, 0.12, 3.0);
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.06, 0.16), frameMat);
      midBar.position.set(bx, 1.15, 3.0);
      this.scene.add(kick, midBar);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.22), frameMat);
    lintel.position.set(0, 3.45, 3.0);
    this.scene.add(lintel);

    // Automatic sliding physical glass doors with aluminum frames
    const doorGeo = new THREE.BoxGeometry(1.48, 2.95, 0.07);
    this.doors.left = new THREE.Mesh(doorGeo, glassMat);
    this.doors.left.position.set(-0.74, 1.48, 3.0);
    this.doors.right = new THREE.Mesh(doorGeo, glassMat);
    this.doors.right.position.set(0.74, 1.48, 3.0);
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#16a34a', emissiveIntensity: 0.35 });
    [this.doors.left, this.doors.right].forEach((d) => {
      const s = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.11, 0.09), stripeMat);
      s.position.y = -0.1;
      const topF = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.11), frameMat);
      topF.position.y = 1.45;
      const botF = topF.clone();
      botF.position.y = -1.45;
      d.add(s, topF, botF);
      this.scene.add(d);
    });

    // Illuminated Storefront Signboard
    const signTex = createStoreSignTexture();
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, emissive: '#ffffff', emissiveMap: signTex, emissiveIntensity: 0.45, roughness: 0.25 });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(18.2, 1.35, 0.35), signMat);
    sign.position.set(0, 4.45, 3.15);
    this.scene.add(sign);

    // Placement Mode Alignment Grid (Supermarket Simulator style, hidden until placement mode)
    this.placementGrid = new THREE.GridHelper(16, 32, '#4ade80', '#334155');
    this.placementGrid.position.set(0, 0.03, -2.5);
    this.placementGrid.visible = false;
    this.scene.add(this.placementGrid);

    this.placementGhost = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.32, depthWrite: false })
    );
    this.placementGhost.visible = false;
    this.scene.add(this.placementGhost);

    this._buildStoreRealismProps();
    this._buildCounter();
    this._buildHiCafeMenuBoard();
    this._buildBeverageFridge();
    this.createShelf('shelf_1', 2.2, -2.4, 0, true);

    this._buildUnlockableSeating();
    this._buildUnlockableMagazineRack();
    this.extraShelves.extra_shelf_1 = this.createShelf('extra_shelf_1', 2.2, -5.2, 0, false);
    this.extraShelves.extra_shelf_2 = this.createShelf('extra_shelf_2', 5.2, -2.4, 0, false);

    // Strictly hide any products that are not yet unlocked!
    this.refreshUnlockedProducts(unlockedProducts);
  }

  refreshUnlockedProducts(unlockedSet) {
    for (const entry of this.productDisplayEntries) {
      const unlocked = unlockedSet.has(entry.productId);
      entry.mesh.visible = unlocked;
    }
  }

  _buildStoreRealismProps() {
    const brushedMap = getBrushedMetalRoughnessMap();
    const metalMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.72, roughness: 0.3 });
    const stainlessMat = new THREE.MeshPhysicalMaterial({
      color: '#e2e8f0',
      roughnessMap: brushedMap,
      metalness: 0.95,
      roughness: 0.14,
      clearcoat: 0.4,
      envMapIntensity: 2.3,
    });
    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: '#f8fafc',
      metalness: 0.98,
      roughness: 0.08,
      clearcoat: 0.5,
      envMapIntensity: 2.5,
    });

    // 1. Air Curtain (空氣門) + CCTV Dome Camera above automatic sliding glass doors
    const airCurtain = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.24, 0.28, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.35 }));
    airCurtain.position.set(0, 3.08, 2.75);
    const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 16), new THREE.MeshStandardMaterial({ color: '#f8fafc' }));
    domeBase.position.set(-2.2, 3.85, 2.1);
    const domeGlass = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), new THREE.MeshStandardMaterial({ color: '#020617', roughness: 0.1, metalness: 0.8 }));
    domeGlass.position.set(-2.2, 3.8, 2.1);
    this.scene.add(airCurtain, domeBase, domeGlass);

    // 2. Storefront Glass Promotional Posters (Double-sided, non-mirrored from both inside AND outside!)
    const posters = [
      { x: -7.2, title: 'CITY CAFE', sub: '第二杯 7 折', bg: '#7c2d12', acc: '#fde047' },
      { x: -5.1, title: '大夜班鮮食', sub: 'i珍食 65 折', bg: '#15803d', acc: '#fef08a' },
      { x: 5.1, title: '冰品抽抽樂', sub: '最低 0 元起', bg: '#dc2626', acc: '#fde047' },
      { x: 7.2, title: '涼麵／便當', sub: '合購省 $15', bg: '#0369a1', acc: '#fde047' },
    ];
    for (const p of posters) {
      const tex = createStorePosterTexture(p.title, p.sub, p.bg, p.acc);
      const posterMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
      const edgeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
      // BoxGeometry UV maps both front (+Z) and back (-Z) right-way-round when viewed directly!
      const poster = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 1.32, 0.012),
        [edgeMat, edgeMat, edgeMat, edgeMat, posterMat, posterMat]
      );
      poster.position.set(p.x, 1.95, 2.91);
      this.scene.add(poster);
    }

    // 3. Hanging Aisle Category Signs from Drop Ceiling (天花板吊掛分類牌)
    const signs = [
      { x: 2.2, z: -2.4, title: '泡麵 ‧ 零食', sub: 'SNACKS & NOODLES', col: '#15803d' },
      { x: 7.1, z: -3.5, title: '冰飲 ‧ 鮮食', sub: 'DRINKS & BENTO', col: '#0369a1' },
      { x: -5.2, z: -2.6, title: '結帳 ‧ 熱食', sub: 'CHECKOUT & COFFEE', col: '#ea580c' },
    ];
    for (const s of signs) {
      const signTex = createAisleSignTexture(s.title, s.sub, s.col);
      const signMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.48, 0.06),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 })
      );
      signMesh.position.set(s.x, 3.25, s.z);
      const rodL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8), metalMat);
      rodL.position.set(s.x - 0.65, 3.65, s.z);
      const rodR = rodL.clone();
      rodR.position.x = s.x + 0.65;
      this.scene.add(signMesh, rodL, rodR);
    }

    // 4. Authentic Taiwanese 5-Tier Stainless Electric Steamed Bun Cabinet (五層不鏽鋼玻璃蒸包機)
    const steamer = new THREE.Group();
    const sBase = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.15, 0.46, 2, 0.015), stainlessMat);
    sBase.position.y = 0.075;
    // Control panel on clerk-facing (-Z) bottom base: water level glass tube, white rotary knob, green/red LEDs
    const waterTube = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 10), createPhysicalGlassMaterial('#bae6fd', 0.45));
    waterTube.position.set(-0.16, 0.08, -0.232);
    const dialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.018, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }));
    dialBase.position.set(0.0, 0.075, -0.234);
    const dialPointer = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.02, 0.024), new THREE.MeshStandardMaterial({ color: '#0f172a' }));
    dialPointer.position.set(0.0, 0.08, -0.24);
    const ledGreen = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 1.8 }));
    ledGreen.position.set(0.11, 0.085, -0.232);
    const ledRed = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.8 }));
    ledRed.position.set(0.15, 0.085, -0.232);
    // 4 Stainless Corner Posts + Stainless Top Cap + 4-Sided Reflective Tempered Glass
    for (const [px, pz] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.58, 0.028), stainlessMat);
      post.position.set(px, 0.43, pz);
      steamer.add(post);
    }
    const sTop = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.055, 0.46, 2, 0.012), stainlessMat);
    sTop.position.y = 0.74;
    const sGlassMat = createPhysicalGlassMaterial('#fff7ed', 0.32);
    const gFront = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.56, 0.012), sGlassMat);
    gFront.position.set(0, 0.43, 0.215);
    const gBack = gFront.clone(); gBack.position.z = -0.215;
    const gLeft = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.56, 0.4), sGlassMat);
    gLeft.position.set(-0.215, 0.43, 0);
    const gRight = gLeft.clone(); gRight.position.x = 0.215;
    // Chrome Door Handle & Latch on clerk-facing (-Z) glass door
    const sHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.14, 10), chromeMat);
    sHandle.position.set(0.15, 0.43, -0.235);
    steamer.add(sBase, waterTube, dialBase, dialPointer, ledGreen, ledRed, sTop, gFront, gBack, gLeft, gRight, sHandle);

    // 5 Chrome Wire-Mesh Racks + Sculpted Pleated Steamed Buns resting SOLIDLY on the racks!
    const bunMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.72 });
    const brownBunMat = new THREE.MeshStandardMaterial({ color: '#d6a46c', roughness: 0.76 });
    const rackYs = [0.22, 0.33, 0.44, 0.55, 0.66];
    rackYs.forEach((ry, rIdx) => {
      const rimF = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.008, 0.008), chromeMat);
      rimF.position.set(0, ry, 0.18);
      const rimB = rimF.clone(); rimB.position.z = -0.18;
      steamer.add(rimF, rimB);
      for (let wx = -0.17; wx <= 0.18; wx += 0.042) {
        const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.36, 6).rotateX(Math.PI / 2), chromeMat);
        wire.position.set(wx, ry, 0);
        steamer.add(wire);
      }
      if (rIdx < 3) {
        for (const [bx, bz] of [[-0.09, -0.07], [0.09, -0.07], [-0.09, 0.08], [0.09, 0.08]]) {
          const paper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.003, 0.09), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }));
          paper.position.set(bx, ry + 0.005, bz);
          const bun = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 12), rIdx === 2 ? brownBunMat : bunMat);
          bun.scale.set(1.05, 0.72, 1.05);
          bun.position.set(bx, ry + 0.036, bz);
          const pleat = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.014, 8), rIdx === 2 ? brownBunMat : bunMat);
          pleat.position.set(bx, ry + 0.07, bz);
          steamer.add(paper, bun, pleat);
        }
      }
    });
    steamer.position.set(-7.55, 1.025, -2.65);
    this.scene.add(steamer);

    // 5. Authentic Taiwanese 7-11 ibon Multimedia Kiosk (Metallic Silver-Gray Upright + Dual Screens + Brochure Rack)
    const kiosk = new THREE.Group();
    const silverMat = new THREE.MeshPhysicalMaterial({ color: '#d4dce6', roughnessMap: brushedMap, metalness: 0.78, roughness: 0.24, clearcoat: 0.3, envMapIntensity: 1.8 });
    const darkBezel = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.32, metalness: 0.5 });
    const kBase = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.92, 0.52, 3, 0.025), silverMat);
    kBase.position.y = 0.46;
    const kUpper = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.96, 0.42, 3, 0.025), silverMat);
    kUpper.position.set(0, 1.38, -0.05);
    // Top Horizontal Ad Banner LCD
    const topBannerTex = createIbonTopBannerTexture();
    const topBezel = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.27, 0.05, 2, 0.01), darkBezel);
    topBezel.position.set(0, 1.68, 0.16);
    const topScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.51, 0.22),
      new THREE.MeshStandardMaterial({ map: topBannerTex, emissive: '#ffffff', emissiveMap: topBannerTex, emissiveIntensity: 0.45 })
    );
    topScreen.position.set(0, 1.68, 0.188);
    // Recessed Angled Main Interactive Touchscreen
    const mainScreenTex = createIbonScreenTexture();
    const mainBezel = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.4, 0.04, 2, 0.01), darkBezel);
    mainBezel.position.set(0, 1.24, 0.18);
    mainBezel.rotation.x = -0.24;
    const mainScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.34),
      new THREE.MeshStandardMaterial({ map: mainScreenTex, emissive: '#ffffff', emissiveMap: mainScreenTex, emissiveIntensity: 0.42 })
    );
    mainScreen.position.set(0, 1.245, 0.203);
    mainScreen.rotation.x = -0.24;
    // IC Card & Ticket Dispenser Bay
    const cardBay = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.12, 0.14, 2, 0.01), darkBezel);
    cardBay.position.set(0, 0.94, 0.24);
    const ticketSlot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.04), new THREE.MeshStandardMaterial({ color: '#020617' }));
    ticketSlot.position.set(-0.12, 0.95, 0.3);
    const nfcPad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 0.09), new THREE.MeshStandardMaterial({ map: createEasyCardReaderTexture(), roughness: 0.3 }));
    nfcPad.position.set(0.12, 1.005, 0.25);
    // 3-Slot Lower Brochure Rack
    const brochureColors = ['#dc2626', '#2563eb', '#16a34a'];
    for (let i = 0; i < 3; i++) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.05), createPhysicalGlassMaterial('#f8fafc', 0.34));
      pocket.position.set(-0.18 + i * 0.18, 0.42, 0.28);
      const flyer = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.21, 0.015), new THREE.MeshStandardMaterial({ color: brochureColors[i], roughness: 0.5 }));
      flyer.position.set(-0.18 + i * 0.18, 0.44, 0.27);
      kiosk.add(pocket, flyer);
    }
    kiosk.add(kBase, kUpper, topBezel, topScreen, mainBezel, mainScreen, cardBay, ticketSlot, nfcPad);
    kiosk.position.set(-8.45, 0, 1.25);
    kiosk.rotation.y = Math.PI / 2;
    this.scene.add(kiosk);
    this.collision.addBox('ibon_kiosk', -8.8, -8.1, 0.9, 1.6, 0, 1.9, 'static', kiosk);

    // 6. Navy Blue Ribbed Upper Fascia + "Hello! ☺" Neon Wall & Staff Backroom Door
    const helloBackMat = new THREE.MeshStandardMaterial({ map: createHelloWallTexture(true), roughness: 0.45 });
    const helloSideMat = new THREE.MeshStandardMaterial({ map: createHelloWallTexture(false), roughness: 0.45 });
    const backFascia = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.95, 0.08), helloBackMat);
    backFascia.position.set(0, 3.38, -7.82);
    const rightFascia = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 10.6), helloSideMat);
    rightFascia.position.set(8.84, 3.38, -2.5);
    this.scene.add(backFascia, rightFascia);

    // Staff Backroom Door
    const staffDoor = new THREE.Group();
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.35, 0.08), new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.5 }));
    doorPanel.position.y = 1.18;
    const doorWin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.1), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.15 }));
    doorWin.position.set(0, 1.78, 0);
    const kickPlate = new THREE.Mesh(new THREE.BoxGeometry(1.13, 0.48, 0.095), stainlessMat);
    kickPlate.position.set(0, 0.24, 0);
    staffDoor.add(doorPanel, doorWin, kickPlate);
    staffDoor.position.set(-1.1, 0, -7.82);
    this.scene.add(staffDoor);

    // 7-9. True Hollow 3D Convenience Store Fixtures stocked wall-to-wall with real interactive products
    buildRealCounterCanopyAndMenus(this.scene);
    buildRealOpenFreshChiller(this.scene, this.collision, this._registerInteractable.bind(this), this.productDisplayEntries);
    buildRealBlackGlassCooler(this.scene, this.collision, this._registerInteractable.bind(this), this.productDisplayEntries);
  }

  _addWall(id, x, y, z, w, h, d, mat) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.scene.add(mesh);
    this.collision.addBox(id, x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, h, 'wall', mesh);
    return mesh;
  }

  _buildCounter() {
    const brushedMap = getBrushedMetalRoughnessMap();
    const woodMat = new THREE.MeshPhysicalMaterial({ color: '#e5e9f0', roughness: 0.28, clearcoat: 0.35, envMapIntensity: 1.3 });
    const topMat = new THREE.MeshPhysicalMaterial({ color: '#f1f5f9', roughness: 0.14, metalness: 0.12, clearcoat: 0.75, clearcoatRoughness: 0.08, envMapIntensity: 1.8 });
    const steelMat = new THREE.MeshPhysicalMaterial({ color: '#e2e8f0', roughnessMap: brushedMap, metalness: 0.95, roughness: 0.14, clearcoat: 0.4, envMapIntensity: 2.3 });
    const chromeMat = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', metalness: 0.98, roughness: 0.08, clearcoat: 0.5, envMapIntensity: 2.5 });
    const trimGreen = new THREE.MeshPhysicalMaterial({ color: '#16a34a', roughness: 0.28, clearcoat: 0.4 });
    const trimOrange = new THREE.MeshPhysicalMaterial({ color: '#f97316', roughness: 0.28, clearcoat: 0.4 });
    const darkKickMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 });

    // Rounded L-counter front bar (leaves X in [-2.35, -1.0] side passage for clerk)
    const frontCounter = new THREE.Group();
    const baseF = new THREE.Mesh(new RoundedBoxGeometry(6.3, 0.9, 0.85, 3, 0.04), woodMat);
    baseF.position.set(-5.55, 0.51, -2.65);
    const toeKick = new THREE.Mesh(new THREE.BoxGeometry(6.24, 0.09, 0.78), darkKickMat);
    toeKick.position.set(-5.55, 0.045, -2.65);
    const topF = new THREE.Mesh(new RoundedBoxGeometry(6.44, 0.09, 0.98, 3, 0.03), topMat);
    topF.position.set(-5.55, 0.98, -2.65);
    const stripeG = new THREE.Mesh(new THREE.BoxGeometry(6.34, 0.1, 0.88), trimGreen);
    stripeG.position.set(-5.55, 0.2, -2.65);
    const stripeO = new THREE.Mesh(new THREE.BoxGeometry(6.34, 0.06, 0.88), trimOrange);
    stripeO.position.set(-5.55, 0.29, -2.65);
    // Customer-facing front impulse shelf recess (classic 7-11 gum/candy counter display rail)
    const impulseShelf = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.03, 0.14, 2, 0.008), steelMat);
    impulseShelf.position.set(-5.1, 0.64, -2.18);
    const impulseLip = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.055, 0.012), createPhysicalGlassMaterial('#ffffff', 0.32));
    impulseLip.position.set(-5.1, 0.67, -2.115);

    // Realistic tempered physical glass sneeze guard partition with chrome clamps
    const guardGlassMat = createPhysicalGlassMaterial('#f0f9ff', 0.30);
    const guardPanel = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.62, 0.018), guardGlassMat);
    guardPanel.position.set(-5.55, 1.4, -2.26);
    const guardTopTrim = new THREE.Mesh(new THREE.BoxGeometry(1.77, 0.022, 0.026), chromeMat);
    guardTopTrim.position.set(-5.55, 1.71, -2.26);
    const clampL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 12), chromeMat);
    clampL.position.set(-6.25, 1.07, -2.26);
    const clampR = clampL.clone();
    clampR.position.x = -4.85;
    frontCounter.add(baseF, toeKick, topF, stripeG, stripeO, impulseShelf, impulseLip, guardPanel, guardTopTrim, clampL, clampR);
    this.scene.add(frontCounter);
    this.collision.addBox('counter_front', -8.75, -2.35, -3.12, -2.18, 0, 1.1, 'counter', frontCounter);

    // Side wing of L-counter along left wall
    const sideCounter = new THREE.Mesh(new RoundedBoxGeometry(0.92, 1.0, 3.6, 3, 0.04), woodMat);
    sideCounter.position.set(-8.25, 0.5, -4.9);
    this.scene.add(sideCounter);
    this.collision.addBox('counter_side', -8.75, -7.75, -6.75, -3.05, 0, 1.1, 'counter', sideCounter);

    // Authentic Taiwanese 7-11 Dual-Screen POS Station (rear-mounted aluminum neck — ZERO clipping through screen!)
    const posGroup = new THREE.Group();
    const posDarkMat = new THREE.MeshPhysicalMaterial({ color: '#111827', roughness: 0.28, metalness: 0.45, clearcoat: 0.35 });
    const posAluMat = new THREE.MeshPhysicalMaterial({ color: '#94a3b8', roughnessMap: brushedMap, metalness: 0.88, roughness: 0.22 });

    // Rear-mounted sleek angled aluminum neck (sits strictly BEHIND the clerk screen, at z = -2.56)
    const neckBase = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.03, 0.2, 2, 0.008), posAluMat);
    neckBase.position.set(-5.1, 1.175, -2.56);
    const neckArm = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.28, 0.055, 2, 0.01), posAluMat);
    neckArm.position.set(-5.1, 1.31, -2.55);
    neckArm.rotation.x = -0.22;

    // Clerk-facing tilted 15" main touchscreen (faces -Z toward clerk, strictly in front of stand!)
    const posTex = createPosScreenTexture();
    const clerkScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.36, 0.042),
      [
        posDarkMat, posDarkMat, posDarkMat, posDarkMat, posDarkMat,
        new THREE.MeshStandardMaterial({ map: posTex, emissive: '#ffffff', emissiveMap: posTex, emissiveIntensity: 0.35 }),
      ]
    );
    clerkScreen.position.set(-5.1, 1.44, -2.64);
    clerkScreen.rotation.x = 0.14;

    // Customer-facing secondary LCD display mounted on +Z side of POS neck
    const custScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.24, 0.03),
      [
        posDarkMat, posDarkMat, posDarkMat, posDarkMat,
        new THREE.MeshStandardMaterial({ map: posTex, emissive: '#ffffff', emissiveMap: posTex, emissiveIntensity: 0.32 }),
        posDarkMat,
      ]
    );
    custScreen.position.set(-5.1, 1.41, -2.47);
    custScreen.rotation.x = -0.1;

    // Thermal Receipt Printer (with white paper receipt sticking out)
    const printer = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.13, 0.18, 2, 0.015), posDarkMat);
    printer.position.set(-5.54, 1.09, -2.72);
    const receipt = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.08, 0.004), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 }));
    receipt.position.set(-5.54, 1.18, -2.72);
    receipt.rotation.x = -0.22;

    // Tilted EasyCard / icash NFC Contactless Reader (facing customer + clerk)
    const readerStand = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.075, 0.15, 2, 0.015), posDarkMat);
    readerStand.position.set(-4.65, 1.06, -2.34);
    readerStand.rotation.x = -0.35;
    const readerFace = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.13), new THREE.MeshStandardMaterial({ map: createEasyCardReaderTexture(), roughness: 0.25 }));
    readerFace.rotation.x = -Math.PI / 2 - 0.35;
    readerFace.position.set(-4.65, 1.102, -2.328);

    // Authentic Taiwanese 7-11 White Physical POS Keypad (tilted beside monitor)
    const keypadBody = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.055, 0.22, 2, 0.01), new THREE.MeshPhysicalMaterial({ color: '#f1f5f9', roughness: 0.28, clearcoat: 0.3 }));
    keypadBody.position.set(-4.64, 1.055, -2.85);
    keypadBody.rotation.x = 0.18;
    const keypadFace = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.19), new THREE.MeshStandardMaterial({ map: createPosKeypadTexture(), roughness: 0.35 }));
    keypadFace.rotation.x = -Math.PI / 2 + 0.18;
    keypadFace.position.set(-4.64, 1.086, -2.85);
    posGroup.add(neckBase, neckArm, clerkScreen, custScreen, printer, receipt, readerStand, readerFace, keypadBody, keypadFace);
    this.scene.add(posGroup);

    // Sliding Cash Drawer
    const drawerHousing = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.14, 0.48, 2, 0.015), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.5 }));
    drawerHousing.position.set(-5.1, 1.09, -2.65);
    this.scene.add(drawerHousing);

    this.cashDrawer = new THREE.Group();
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.42), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 }));
    const bills1000 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.24), new THREE.MeshStandardMaterial({ color: '#2563eb' }));
    bills1000.position.set(-0.15, 0.04, 0);
    const bills100 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.24), new THREE.MeshStandardMaterial({ color: '#dc2626' }));
    bills100.position.set(0.0, 0.04, 0);
    const coins = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.8 }));
    coins.position.set(0.16, 0.04, 0);
    this.cashDrawer.add(tray, bills1000, bills100, coins);
    this.cashDrawer.position.set(-5.1, 1.08, -2.65);
    this.scene.add(this.cashDrawer);
    this._registerInteractable(drawerHousing, 'register', '開啟 3D 收銀機抽屜（收錢／找零）');
    this._registerInteractable(tray, 'register', '開啟 3D 收銀機抽屜（收錢／找零）');

    // Scanner Cradle + Coiled Cord + 3D Barcode Scanner solidly resting ON the checkout countertop!
    const cradle = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.05, 0.18, 2, 0.012), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 }));
    cradle.position.copy(this.scannerCradlePos);
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(this.scannerCradlePos.x, this.scannerCradlePos.y, this.scannerCradlePos.z + 0.08),
      new THREE.Vector3(this.scannerCradlePos.x - 0.1, this.scannerCradlePos.y - 0.01, this.scannerCradlePos.z + 0.15),
      new THREE.Vector3(this.scannerCradlePos.x - 0.25, this.scannerCradlePos.y - 0.018, this.scannerCradlePos.z + 0.16),
      new THREE.Vector3(this.scannerCradlePos.x - 0.34, this.scannerCradlePos.y - 0.025, this.scannerCradlePos.z + 0.12),
    ]);
    const scannerCord = new THREE.Mesh(
      new THREE.TubeGeometry(cordCurve, 16, 0.006, 8, false),
      new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.7 })
    );
    this.scene.add(cradle, scannerCord);
    this._registerInteractable(cradle, 'scanner_cradle', '拿取／放回 3D 掃碼機');

    this.scannerWorldMesh = createScannerMesh();
    this.scannerWorldMesh.position.set(this.scannerCradlePos.x, this.scannerCradlePos.y + 0.085, this.scannerCradlePos.z);
    this.scannerWorldMesh.rotation.y = Math.PI;
    this.scene.add(this.scannerWorldMesh);
    this._registerInteractable(this.scannerWorldMesh, 'scanner_cradle', '拿起 3D 掃碼機');

    // Real Taiwanese Convenience Store Tea-Egg Electric Pot
    const eggPot = new THREE.Group();
    const potBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.235, 0.27, 26, 1, true),
      new THREE.MeshPhysicalMaterial({ map: createTeaEggPotWrapTexture(), roughness: 0.25, clearcoat: 0.45, envMapIntensity: 1.4 })
    );
    potBody.position.y = 0.135;
    const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.02, 10, 28).rotateX(Math.PI / 2), steelMat);
    potRim.position.y = 0.27;
    const potBase = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.25, 0.03, 24), steelMat);
    potBase.position.y = 0.015;
    const broth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.232, 0.232, 0.03, 22),
      new THREE.MeshPhysicalMaterial({ color: '#3b1806', roughness: 0.06, clearcoat: 1.0, envMapIntensity: 2.0 })
    );
    broth.position.y = 0.252;
    const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 8), steelMat);
    ladle.position.set(0.14, 0.34, 0);
    ladle.rotation.z = -0.5;
    eggPot.add(potBody, potRim, potBase, broth, ladle);
    const crackEggMat = new THREE.MeshPhysicalMaterial({ map: createTeaEggShellTexture(), roughness: 0.18, clearcoat: 0.72, envMapIntensity: 1.6 });
    for (let i = 0; i < 8; i++) {
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 12), crackEggMat);
      egg.scale.set(0.84, 1.16, 0.84);
      const ang = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? 0.13 : 0.075;
      egg.position.set(Math.cos(ang) * rad, 0.268, Math.sin(ang) * rad);
      egg.rotation.set(0.3, ang, 0.2);
      eggPot.add(egg);
    }
    eggPot.position.set(-3.1, 1.02, -2.65);
    this.scene.add(eggPot);
    this._registerInteractable(potBody, 'product_source', '拿取 阿婆秘製茶葉蛋', { productId: 'teaegg' });

    // Authentic Taiwanese 7-Roller Stainless Hot-Dog Grill (7支鍍鉻滾輪 + 黑色溫控面板 + 弧形壓克力防塵罩)
    const grill = new THREE.Group();
    const gBase = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.13, 0.48, 2, 0.015), steelMat);
    gBase.position.y = 0.065;
    const dripPan = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.012, 0.4), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.25 }));
    dripPan.position.set(0, 0.132, 0);
    // Matte-black front control strip with red power toggle switch, rotary dial, and pilot LED (clerk-facing -Z)
    const ctrlPanel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.085, 0.018), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4 }));
    ctrlPanel.position.set(0, 0.068, -0.238);
    const powerSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.036, 0.02), new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#ef4444', emissiveIntensity: 0.7 }));
    powerSwitch.position.set(-0.22, 0.068, -0.246);
    const knob1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.022, 14).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.35 }));
    knob1.position.set(-0.06, 0.068, -0.248);
    const knob2 = knob1.clone();
    knob2.position.x = 0.08;
    const pilotLamp = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.8 }));
    pilotLamp.position.set(0.2, 0.068, -0.248);
    // Brushed stainless beveled side cheeks
    const gSideL = new THREE.Mesh(new RoundedBoxGeometry(0.032, 0.19, 0.46, 2, 0.01), steelMat);
    gSideL.position.set(-0.315, 0.14, 0);
    const gSideR = gSideL.clone(); gSideR.position.x = 0.315;
    // Curved clear acrylic sneeze guard hood
    const sneezeMat = createPhysicalGlassMaterial('#fff7ed', 0.30);
    const hoodArc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.23, 0.63, 20, 1, true, -Math.PI * 0.48, Math.PI * 0.96).rotateZ(Math.PI / 2),
      sneezeMat
    );
    hoodArc.position.set(0, 0.19, 0.01);
    const hoodSideL = new THREE.Mesh(new THREE.CircleGeometry(0.23, 20, 0, Math.PI).rotateY(-Math.PI / 2), sneezeMat);
    hoodSideL.position.set(-0.315, 0.19, 0.01);
    const hoodSideR = new THREE.Mesh(new THREE.CircleGeometry(0.23, 20, 0, Math.PI).rotateY(Math.PI / 2), sneezeMat);
    hoodSideR.position.set(0.315, 0.19, 0.01);
    grill.add(gBase, dripPan, ctrlPanel, powerSwitch, knob1, knob2, pilotLamp, gSideL, gSideR, hoodArc, hoodSideL, hoodSideR);

    // 7 gleaming chrome horizontal rollers with white PTFE end bushings
    const bushingMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
    for (let r = 0; r < 7; r++) {
      const rz = -0.18 + r * 0.06;
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.6, 14).rotateZ(Math.PI / 2), chromeMat);
      roller.position.set(0, 0.165, rz);
      const bushL = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.016, 10).rotateZ(Math.PI / 2), bushingMat);
      bushL.position.set(-0.295, 0.165, rz);
      const bushR = bushL.clone(); bushR.position.x = 0.295;
      grill.add(roller, bushL, bushR);
    }
    const dogMat = new THREE.MeshPhysicalMaterial({ color: '#9a3412', roughness: 0.22, clearcoat: 0.7, envMapIntensity: 1.5 });
    for (let i = 0; i < 5; i++) {
      const dog = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.21, 8, 14), dogMat);
      dog.rotation.z = Math.PI / 2;
      dog.position.set(0, 0.188, -0.15 + i * 0.06);
      grill.add(dog);
      this.hotdogMeshes.push(dog);
    }
    grill.position.set(-6.7, 1.025, -2.65);
    this.scene.add(grill);

    // Sculpted 3D Let's Cafe Self-Serve Espresso Machine (07_coffee.png)
    buildRealLetsCafeStation(this.scene);

    // Microwave Oven on Side Counter
    const micro = new THREE.Group();
    const mBody = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.4, 0.46, 2, 0.02), new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.28, metalness: 0.25 }));
    const mDoor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.04), new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#f59e0b', emissiveIntensity: 0.22 }));
    mDoor.position.set(-0.07, 0, 0.23);
    const mHandle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.22, 0.04), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.8 }));
    mHandle.position.set(0.11, 0, 0.25);
    micro.add(mBody, mDoor, mHandle);
    micro.position.set(-8.2, 1.2, -5.2);
    micro.rotation.y = Math.PI / 2;
    this.scene.add(micro);
    this._registerInteractable(mBody, 'microwave', '使用超商微波爐');

    // Under-Counter Physical Weapon Rack (facing clerk side -Z)
    const rackBack = new THREE.Mesh(new RoundedBoxGeometry(2.65, 0.68, 0.08, 2, 0.02), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.55 }));
    rackBack.position.set(-5.4, 0.52, -3.12);
    this.scene.add(rackBack);

    WEAPONS.forEach((w, idx) => {
      const slotX = -6.3 + idx * 0.62;
      const slotPos = new THREE.Vector3(slotX, 0.56, -3.26);
      const peg = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.16), new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6 }));
      peg.position.set(slotX, 0.46, -3.22);
      this.scene.add(peg);

      const wMesh = createWeaponMesh(w.id);
      wMesh.position.copy(slotPos);
      wMesh.rotation.y = Math.PI / 2;
      wMesh.scale.setScalar(0.72);
      wMesh.visible = false;
      this.scene.add(wMesh);

      this.weaponRackSlots.push({
        weaponId: w.id,
        mesh: wMesh,
        peg,
        unlocked: false,
        onRack: true,
        slotPos,
      });

      this._registerInteractable(peg, 'weapon_rack', `武器架：${w.name}`, { weaponId: w.id });
      this._registerInteractable(wMesh, 'weapon_rack', `拿取／放回 ${w.name}`, { weaponId: w.id });
    });
  }

  _buildHiCafeMenuBoard() {
    // Authentic Backlit Hi-Café / 7-TWELVE Illuminated Beverage Menu Lightbox (replaces colored squares!)
    const board = new THREE.Group();
    const aluFrameMat = new THREE.MeshPhysicalMaterial({
      color: '#1e293b',
      metalness: 0.82,
      roughness: 0.24,
      clearcoat: 0.4,
      envMapIntensity: 1.8,
    });
    const chassis = new THREE.Mesh(new RoundedBoxGeometry(3.85, 1.88, 0.14, 2, 0.02), aluFrameMat);
    const menuTex = createHiCafeMenuTexture();
    const menuFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.68, 1.72),
      new THREE.MeshStandardMaterial({
        map: menuTex,
        emissive: '#ffffff',
        emissiveMap: menuTex,
        emissiveIntensity: 0.52,
        roughness: 0.22,
      })
    );
    menuFace.position.z = 0.072;
    // Protective glossy acrylic front glass with subtle reflection
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.74), createPhysicalGlassMaterial('#ffffff', 0.16));
    frontGlass.position.z = 0.078;
    board.add(chassis, menuFace, frontGlass);
    board.position.set(-5.2, 2.28, -7.82);
    this.scene.add(board);
  }

  _buildBeverageFridge() {
    // True hollow 4-door glass cooler with 5 shelves, vertical LEDs & 180+ real 3D PET bottles (03_fridge.png)
    buildRealBeverageFridge(
      this.scene,
      this.collision,
      this._registerInteractable.bind(this),
      this.productDisplayEntries,
      this.destructibles
    );
  }

  createShelf(id, x, z, rotY = 0, visible = true) {
    const g = new THREE.Group();
    // Clean White Powder-Coated Gondola Shelf + Real 3D Instanced Stock (05_snacks.png)
    const frameMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
    const metalMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.45, roughness: 0.32 });

    const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.78, 0.08), frameMat);
    back.position.y = 0.89;
    g.add(back);

    for (let lv = 0; lv < 4; lv++) {
      const board = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.055, 0.8, 2, 0.01), frameMat);
      board.position.y = 0.25 + lv * 0.44;
      const tagStrip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.042, 0.022), new THREE.MeshStandardMaterial({ color: '#f97316' }));
      tagStrip.position.set(0, 0.25 + lv * 0.44, 0.4);
      g.add(board, tagStrip);
    }

    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.78, 0.8), metalMat);
    sideL.position.set(-1.18, 0.89, 0);
    const sideR = sideL.clone();
    sideR.position.x = 1.18;
    g.add(sideL, sideR);

    populateReal3DShelfStock(g);

    // Pack ALL 4 tiers on BOTH front (+Z) and back (-Z) sides wall-to-wall with snacks, cup noodles & bread!
    const shelfProds = PRODUCTS.filter((p) => p.category === 'shelf');
    for (let lv = 0; lv < 4; lv++) {
      for (const side of [1, -1]) {
        const p = shelfProds[(lv + (side < 0 ? 2 : 0)) % shelfProds.length];
        const cols = p.shape === 'box' || p.shape === 'smallcup' ? 9 : 7;
        const span = 2.04;
        for (let c = 0; c < cols; c++) {
          const xPos = -span / 2 + (c / (cols - 1)) * span;
          const pm = createProductMesh(p);
          pm.position.set(xPos, 0.28 + lv * 0.44, side * 0.22);
          pm.rotation.y = side < 0 ? Math.PI : 0;
          g.add(pm);
          this.productDisplayEntries.push({ mesh: pm, productId: p.id });
          this._registerInteractable(pm, 'product_source', `拿取 ${p.name}`, { productId: p.id });
        }
      }
    }

    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    g.visible = visible;
    g.userData.placeableId = id;
    g.userData.placeableName = id === 'shelf_1' ? '主商品貨架 #1' : `擴充貨架 (${id})`;
    this.scene.add(g);

    const collider = this.collision.addBox(id, x - 1.25, x + 1.25, z - 0.45, z + 0.45, 0, 1.8, 'destructible', g);
    collider.active = visible;

    this.destructibles.push({ id, group: g, colliderId: id, destroyed: false, initiallyVisible: visible });
    this.placeableGroups.push({ id, name: g.userData.placeableName, group: g, halfW: 1.25, halfD: 0.45 });
    return g;
  }

  _buildUnlockableSeating() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.45 });
    const legMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.65, roughness: 0.3 });

    const tableTop = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.08, 0.65, 2, 0.02), wood);
    tableTop.position.set(0, 0.92, 0);
    g.add(tableTop);
    for (const lx of [-1.4, 1.4]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.92, 12), legMat);
      leg.position.set(lx, 0.46, 0);
      g.add(leg);
    }
    for (const sx of [-0.95, 0, 0.95]) {
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16), wood);
      seat.position.set(sx, 0.6, -0.58);
      const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 10), legMat);
      sLeg.position.set(sx, 0.3, -0.58);
      g.add(seat, sLeg);
    }

    g.position.set(5.2, 0, 2.25);
    g.visible = false;
    this.scene.add(g);
    this.seatingGroup = g;

    const col = this.collision.addBox('seating_area', 3.55, 6.85, 1.5, 2.65, 0, 1.1, 'destructible', g);
    col.active = false;
    this.destructibles.push({ id: 'seating_area', group: g, colliderId: 'seating_area', destroyed: false });
    this.placeableGroups.push({ id: 'seating_area', name: '休息區桌椅', group: g, halfW: 1.65, halfD: 0.65 });
    this.seatPositions = [
      new THREE.Vector3(4.25, 0, 1.65),
      new THREE.Vector3(5.2, 0, 1.65),
      new THREE.Vector3(6.15, 0, 1.65),
    ];
  }

  _buildUnlockableMagazineRack() {
    const g = new THREE.Group();
    const stand = new THREE.Mesh(new RoundedBoxGeometry(1.6, 1.48, 0.5, 2, 0.02), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45 }));
    stand.position.y = 0.74;
    g.add(stand);

    const coverColors = ['#ec4899', '#f43f5e', '#a855f7', '#f59e0b', '#06b6d4'];
    for (let i = 0; i < 5; i++) {
      const mag = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.34, 0.03),
        new THREE.MeshStandardMaterial({ color: coverColors[i], emissive: coverColors[i], emissiveIntensity: 0.14 })
      );
      mag.position.set(-0.56 + i * 0.28, 1.05, 0.27);
      mag.rotation.x = -0.18;
      g.add(mag);
      this._registerInteractable(mag, 'magazine', '翻閱大夜班惡搞擦邊雜誌（活網聖光特刊）');
    }
    this._registerInteractable(stand, 'magazine', '翻閱大夜班惡搞擦邊雜誌（活網聖光特刊）');

    g.position.set(-5.6, 0, 2.35);
    g.visible = false;
    this.scene.add(g);
    this.magazineGroup = g;

    const col = this.collision.addBox('magazine_rack', -6.45, -4.75, 2.05, 2.65, 0, 1.5, 'destructible', g);
    col.active = false;
    this.destructibles.push({ id: 'magazine_rack', group: g, colliderId: 'magazine_rack', destroyed: false });
    this.placeableGroups.push({ id: 'magazine_rack', name: '雜誌書報架', group: g, halfW: 0.85, halfD: 0.35 });
  }

  unlockFacility(id) {
    if (id === 'seating_area' && this.seatingGroup) {
      this.seatingGroup.visible = true;
      this.collision.setActive('seating_area', true);
    } else if (id === 'magazine_rack' && this.magazineGroup) {
      this.magazineGroup.visible = true;
      this.collision.setActive('magazine_rack', true);
    } else if (this.extraShelves[id]) {
      this.extraShelves[id].visible = true;
      this.collision.setActive(id, true);
    }
  }

  unlockWeapon(weaponId) {
    const slot = this.weaponRackSlots.find((s) => s.weaponId === weaponId);
    if (slot) {
      slot.unlocked = true;
      slot.onRack = true;
      slot.mesh.visible = true;
    }
  }

  isPlacementValid(id, x, z, rotY) {
    const item = this.placeableGroups.find((p) => p.id === id);
    if (!item) return false;
    const isRot = Math.abs(Math.sin(rotY)) > 0.5;
    const hw = isRot ? item.halfD : item.halfW;
    const hd = isRot ? item.halfW : item.halfD;
    const minX = x - hw;
    const maxX = x + hw;
    const minZ = z - hd;
    const maxZ = z + hd;
    // Keep strictly inside store interior bounds with wall clearance
    if (minX < -8.65 || maxX > 7.65 || minZ < -7.55 || maxZ > 2.65) return false;
    // Do not block automatic sliding front doorway corridor
    if (maxX > -1.75 && minX < 1.75 && maxZ > 1.35) return false;
    // Do not block counter / clerk behind-counter workspace
    if (minX < -1.85 && minZ < -1.65) return false;
    // Check AABB overlap against all other active colliders
    const pad = 0.08;
    for (const box of this.collision.boxes) {
      if (!box.active || box.id === id) continue;
      if (maxX + pad > box.minX && minX - pad < box.maxX && maxZ + pad > box.minZ && minZ - pad < box.maxZ) {
        return false;
      }
    }
    return true;
  }

  previewPlacement(id, x, z, rotY) {
    const item = this.placeableGroups.find((p) => p.id === id);
    if (!item) return false;
    const valid = this.isPlacementValid(id, x, z, rotY);
    if (this.placementGrid) this.placementGrid.visible = true;
    if (this.placementGhost) {
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const w = (isRot ? item.halfD : item.halfW) * 2;
      const d = (isRot ? item.halfW : item.halfD) * 2;
      this.placementGhost.scale.set(w, 1.85, d);
      this.placementGhost.position.set(x, 0.93, z);
      this.placementGhost.material.color.set(valid ? '#22c55e' : '#ef4444');
      this.placementGhost.visible = true;
    }
    item.group.position.set(x, 0, z);
    item.group.rotation.y = rotY;
    if (valid) {
      const isRot = Math.abs(Math.sin(rotY)) > 0.5;
      const hw = isRot ? item.halfD : item.halfW;
      const hd = isRot ? item.halfW : item.halfD;
      this.collision.updateBox(id, x - hw, x + hw, z - hd, z + hd);
    }
    return valid;
  }

  hidePlacementPreview() {
    if (this.placementGrid) this.placementGrid.visible = false;
    if (this.placementGhost) this.placementGhost.visible = false;
  }

  movePlaceable(id, x, z, rotY) {
    const item = this.placeableGroups.find((p) => p.id === id);
    if (!item) return;
    item.group.position.set(x, 0, z);
    item.group.rotation.y = rotY;
    const isRot = Math.abs(Math.sin(rotY)) > 0.5;
    const hw = isRot ? item.halfD : item.halfW;
    const hd = isRot ? item.halfW : item.halfD;
    this.collision.updateBox(id, x - hw, x + hw, z - hd, z + hd);
  }

  destroyNear(worldPos, radius = 3.8) {
    let count = 0;
    for (const d of this.destructibles) {
      if (d.destroyed || !d.group.visible) continue;
      const box = new THREE.Box3().setFromObject(d.group);
      const center = new THREE.Vector3();
      box.getCenter(center);
      if (center.distanceTo(worldPos) <= radius + 1.8) {
        d.destroyed = true;
        d.group.visible = false;
        this.collision.setActive(d.colliderId, false);
        count++;
      }
    }
    return count;
  }

  repairAllDestructibles(unlockedFacilities = new Set()) {
    for (const d of this.destructibles) {
      if (!d.destroyed) continue;
      const shouldBeVisible =
        d.id === 'fridge_main' ||
        d.id === 'shelf_1' ||
        unlockedFacilities.has(d.id);
      d.destroyed = false;
      d.group.visible = shouldBeVisible;
      this.collision.setActive(d.colliderId, shouldBeVisible);
    }
  }

  update(dt, actorsNearDoor) {
    // Rotate hot dogs on roller grill
    for (const dog of this.hotdogMeshes) {
      dog.rotation.x += dt * 1.8;
    }

    const shouldOpen = actorsNearDoor.some((p) => Math.abs(p.x) < 2.2 && Math.abs(p.z - 3.0) < 2.4);
    const target = shouldOpen ? 1 : 0;
    this.doors.openAmount += (target - this.doors.openAmount) * Math.min(1, dt * 6);
    if (this.doors.left && this.doors.right) {
      this.doors.left.position.x = -0.74 - this.doors.openAmount * 1.15;
      this.doors.right.position.x = 0.74 + this.doors.openAmount * 1.15;
    }

    if (this.cashDrawer) {
      const targetZ = this.cashDrawerOpen ? -3.02 : -2.65;
      this.cashDrawer.position.z += (targetZ - this.cashDrawer.position.z) * Math.min(1, dt * 10);
    }
  }

  _registerInteractable(mesh, type, label, data = {}) {
    mesh.userData.interactable = { type, label, data };
    this.interactables.push(mesh);
  }
}
