import * as THREE from 'three';

import { LEVEL_CONFIGS, PRODUCTS, FACILITIES, WEAPONS } from './core/config.js';
import { createStoreEnvironment } from './core/envMap.js';
import { modelRegistry } from './core/modelLoader.js';
import { CollisionSystem } from './core/collision.js';
import { StoreBuilder } from './world/storeBuilder.js';
import { StreetBuilder } from './world/streetBuilder.js';
import { PlayerController } from './systems/playerController.js';
import { TrafficSystem } from './systems/trafficSystem.js';
import { CustomerSystem } from './systems/customerSystem.js';
import { CheckoutSystem } from './systems/checkoutSystem.js';
import { CombatSystem } from './systems/combatSystem.js';
import { UISystem } from './systems/uiSystem.js';
import { sound } from './core/audio.js';

// Central mutable game state
const gameState = {
  cash: 150,
  level: 1,
  negativeReviews: 0,
  unlockedProducts: new Set(PRODUCTS.map((p) => p.id)),
  unlockedFacilities: new Set(),
  unlockedWeapons: new Set(),
  prices: Object.fromEntries(PRODUCTS.map((p) => [p.id, p.basePrice])),
};

const container = document.getElementById('game-container');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0b1220');
scene.fog = new THREE.FogExp2('#0b1220', 0.0115);

scene.environment = createStoreEnvironment(renderer);
scene.environmentIntensity = 1.35;

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 140);
scene.add(camera);

scene.add(new THREE.HemisphereLight('#d8e6f8', '#1e293b', 0.48));
const moonLight = new THREE.DirectionalLight('#dbeafe', 0.65);
moonLight.position.set(16, 26, 20);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.bias = -0.0004;
moonLight.shadow.normalBias = 0.025;
moonLight.shadow.camera.left = -30;
moonLight.shadow.camera.right = 30;
moonLight.shadow.camera.top = 26;
moonLight.shadow.camera.bottom = -22;
scene.add(moonLight);

// Interior overhead key directional shadow light (grounds shelves, counter props & customers with crisp contact shadows!)
const storeKeyLight = new THREE.DirectionalLight('#fffbf0', 0.52);
storeKeyLight.position.set(-2, 9, 1);
storeKeyLight.target.position.set(0, 0, -3.2);
storeKeyLight.castShadow = true;
storeKeyLight.shadow.mapSize.set(2048, 2048);
storeKeyLight.shadow.bias = -0.0003;
storeKeyLight.shadow.normalBias = 0.02;
storeKeyLight.shadow.camera.left = -11;
storeKeyLight.shadow.camera.right = 11;
storeKeyLight.shadow.camera.top = 9;
storeKeyLight.shadow.camera.bottom = -9;
storeKeyLight.shadow.camera.near = 1;
storeKeyLight.shadow.camera.far = 18;
scene.add(storeKeyLight, storeKeyLight.target);

const collision = new CollisionSystem();
const store = new StoreBuilder(scene, collision);
const street = new StreetBuilder(scene, collision);

let player, traffic, customers, checkout, combat, ui;

function getCurrentLevelConfig() {
  return LEVEL_CONFIGS[Math.min(gameState.level - 1, LEVEL_CONFIGS.length - 1)];
}

async function init() {
  ui = new UISystem(gameState, {
    onResume: () => player.requestLock(),
    onExitLock: () => player.exitLock(),
    onRepairScene: () => {
      store.repairAllDestructibles(gameState.unlockedFacilities);
      ui.showRepairButton(false);
      ui.showToast('🔧 已一鍵修復所有被炸毀的超商場景物件！');
    },
    onPayPoliceFine: () => {
      gameState.cash = Math.max(0, gameState.cash - 1000);
      customers.dismissPoliceVisitor();
      ui.showToast('💸 已繳交 $1,000 罰金，員警收隊離開。下次別黑吃黑了！', 'warn');
      player.requestLock();
    },
    onRefusePoliceFine: () => {
      customers.spawnBoss('police');
      player.requestLock();
    },
    onRetryLevel: () => {
      gameState.negativeReviews = 0;
      customers.resetAll();
      player.resetForLevel();
      store.repairAllDestructibles(gameState.unlockedFacilities);
      ui.showToast(`🔄 已從第 ${gameState.level} 關重新開始！`);
      player.requestLock();
    },
    onShopAction: handleShopAction,
  });

  ui.setLoading(15, '檢查外部 Blender .glb / Draco 模型資產...');
  await modelRegistry.preloadOptional([
    ...PRODUCTS.map((p) => p.id),
    'bmw', 'benz', 'toyota', 'honda', 'customer',
  ]);

  ui.setLoading(28, '建構高精細台北超商 3D 場景、物理玻璃與商品包裝...');
  store.build(gameState.unlockedProducts);
  await new Promise((r) => setTimeout(r, 60));

  ui.setLoading(50, '鋪設台北綠色標線型人行道、磁磚大樓、不鏽鋼水塔與街景...');
  street.build();
  await new Promise((r) => setTimeout(r, 60));

  ui.setLoading(78, '初始化零穿模車流、顧客 AI、搧巴掌與重型武器系統...');
  player = new PlayerController(camera, renderer.domElement, scene, collision);
  traffic = new TrafficSystem(scene, collision, street, ui);
  customers = new CustomerSystem(scene, store, ui, gameState);
  checkout = new CheckoutSystem(store, customers, ui, gameState);
  combat = new CombatSystem(scene, store, customers, traffic, ui, gameState);

  player.onLockChange = (locked) => ui.onPointerLockChange(locked);
  player.onPlacementChange = (pm) => ui.setPlacementBanner(pm);
  player.onPlacementCancel = (canceled) => {
    store.movePlaceable(canceled.id, canceled.origX, canceled.origZ, canceled.origRotY);
    store.hidePlacementPreview();
    ui.showToast('已取消擺放並還原至原本位置。');
  };
  ui.updateHandHud(player);

  // Bind mouse sensitivity slider
  const sensSlider = document.getElementById('sens-slider');
  const sensVal = document.getElementById('sens-val');
  if (sensSlider && sensVal) {
    sensSlider.value = String(player.sensitivityScale);
    sensVal.textContent = `${player.sensitivityScale.toFixed(1)}x`;
    sensSlider.addEventListener('input', () => {
      const v = Number(sensSlider.value);
      player.setSensitivityScale(v);
      sensVal.textContent = `${v.toFixed(1)}x`;
    });
  }

  bindGameplayInputs();

  ui.setLoading(100, '載入完成！準備開始台北超商大夜班...');
  await new Promise((r) => setTimeout(r, 120));
  ui.finishLoading();

  window.__GAME_DEBUG__ = {
    gameState,
    player,
    store,
    street,
    traffic,
    customers,
    checkout,
    combat,
    ui,
    forceLevel: (lv) => {
      gameState.level = lv;
      ui.renderShop();
    },
    addCash: (amt) => {
      gameState.cash += amt;
      ui.renderShop();
    },
  };

  animate();
}

function handleShopAction(act, id) {
  if (act === 'inc' || act === 'dec') {
    const p = PRODUCTS.find((x) => x.id === id);
    if (!p) return;
    const cur = gameState.prices[id] ?? p.basePrice;
    const next = act === 'inc' ? Math.min(p.maxPrice, cur + 5) : Math.max(p.minPrice, cur - 5);
    gameState.prices[id] = next;
  } else if (act === 'unlock_prod') {
    const p = PRODUCTS.find((x) => x.id === id);
    if (!p || gameState.cash < p.unlockCost) return;
    gameState.cash -= p.unlockCost;
    gameState.unlockedProducts.add(id);
    store.refreshUnlockedProducts(gameState.unlockedProducts);
    sound.cashRegister();
    ui.showToast(`📦 已進貨解鎖並上架新商品：${p.name}！`);
  } else if (act === 'buy_fac') {
    const f = FACILITIES.find((x) => x.id === id);
    if (!f || gameState.cash < f.cost) return;
    gameState.cash -= f.cost;
    gameState.unlockedFacilities.add(id);
    store.unlockFacility(id);
    sound.cashRegister();
    ui.showToast(`🏪 已購入設施：${f.name}！可在商店隨時移動擺放位置`);
  } else if (act === 'buy_wpn') {
    const w = WEAPONS.find((x) => x.id === id);
    if (!w || gameState.cash < w.cost) return;
    gameState.cash -= w.cost;
    gameState.unlockedWeapons.add(id);
    store.unlockWeapon(id);
    sound.cashRegister();
    ui.showToast(`🔫 已購入「${w.name}」！已實體擺放在櫃檯下方的武器架上，請低頭拿取！`);
  } else if (act === 'move') {
    const item = store.placeableGroups.find((p) => p.id === id);
    if (!item) return;
    player.placementMode = {
      id: item.id,
      name: item.name,
      rotY: item.group.rotation.y,
      origX: item.group.position.x,
      origZ: item.group.position.z,
      origRotY: item.group.rotation.y,
      gridSnap: true,
      valid: true,
    };
    ui.setPlacementBanner(player.placementMode);
    ui.setShopOpen(false);
    ui.showToast(`📦 進入擺放模式：綠色可放／紅色重疊禁止！G 切換格點吸附、R 旋轉 90°、ESC 取消還原`);
  }
}

const interactRay = new THREE.Raycaster();
let hoveredInteractable = null;

function findHoveredInteractable() {
  interactRay.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hits = interactRay.intersectObjects(store.interactables, true);
  for (const h of hits) {
    if (h.distance > 3.6) continue;
    let obj = h.object;
    let visible = obj.visible;
    while (obj && !obj.userData.interactable) {
      obj = obj.parent;
      if (obj && !obj.visible) visible = false;
    }
    if (obj && visible && obj.visible && obj.userData.interactable) {
      return { obj, meta: obj.userData.interactable };
    }
  }
  return null;
}

function handleInteract() {
  if (!hoveredInteractable) return;
  const { obj, meta } = hoveredInteractable;

  if (meta.type === 'scanner_cradle') {
    if (!player.heldItem) {
      player.setHeldItem({ kind: 'scanner' });
      store.scannerWorldMesh.visible = false;
      sound.scanBeep();
      ui.updateHandHud(player);
    } else if (player.heldItem.kind === 'scanner') {
      player.setHeldItem(null);
      store.scannerWorldMesh.visible = true;
      sound.scanBeep();
      ui.updateHandHud(player);
      ui.showToast('掃碼機已放回櫃檯座充！');
    } else {
      ui.showToast('單手單物規則：請先放下或丟掉手中物品才能拿掃碼機！', 'warn');
    }
  } else if (meta.type === 'counter_item') {
    if (!player.heldItem) {
      // Empty-handed Left-Click steals the customer's checkout item right off the counter!
      const stolen = customers.stealCounterItem(obj);
      if (stolen) {
        player.setHeldItem({
          kind: 'product',
          productId: stolen.productId,
          stolenFromCustomerId: stolen.customerId,
        });
        ui.updateHandHud(player);
        ui.showToast('😈 你直接把客人結帳台上的商品拿起來了！按住左鍵蓄力丟他試試！', 'warn');
      }
    } else {
      checkout.scanCounterItem(obj, player);
    }
  } else if (meta.type === 'register') {
    checkout.openRegister(player);
  } else if (meta.type === 'microwave') {
    sound.scanBeep();
    ui.showToast('🔥 微波爐正常運作中！結帳便當時會自動詢問是否幫忙微波。');
  } else if (meta.type === 'magazine') {
    player.exitLock();
    ui.openMagazineModal();
  } else if (meta.type === 'product_source') {
    if (player.heldItem) {
      ui.showToast('單手單物規則：你手上已經拿著東西了！按住左鍵蓄力丟出，或按 F 放下。', 'warn');
      return;
    }
    const prod = PRODUCTS.find((p) => p.id === meta.data.productId);
    if (!prod || !gameState.unlockedProducts.has(prod.id)) return;
    player.setHeldItem({ kind: 'product', productId: prod.id });
    ui.updateHandHud(player);
  } else if (meta.type === 'weapon_rack') {
    const slot = store.weaponRackSlots.find((s) => s.weaponId === meta.data.weaponId);
    if (!slot || !slot.unlocked) {
      ui.showToast('此武器尚未在右上角商店購買！', 'warn');
      return;
    }
    if (!player.heldItem && slot.onRack) {
      slot.onRack = false;
      slot.mesh.visible = false;
      player.setHeldItem({ kind: 'weapon', weaponId: slot.weaponId });
      ui.updateHandHud(player);
    } else if (player.heldItem && player.heldItem.kind === 'weapon' && player.heldItem.weaponId === slot.weaponId) {
      slot.onRack = true;
      slot.mesh.visible = true;
      player.setHeldItem(null);
      ui.updateHandHud(player);
      ui.showToast('武器已放回櫃檯下武器架！');
    } else {
      ui.showToast('單手單物規則：請先放回手上物品才能拿取另一把武器！', 'warn');
    }
  }
}

let isLeftMouseDown = false;

function bindGameplayInputs() {
  renderer.domElement.addEventListener('mousedown', (e) => {
    // Strictly Left-Click ONLY; Right-Click has zero gameplay function
    if (e.button !== 0) return;

    if (!player.isLocked) {
      player.requestLock();
      return;
    }
    if (player.placementMode) {
      if (!player.placementMode.valid) {
        sound.errorBeep();
        ui.showToast('🚫 此位置與牆壁、通道或其他貨架重疊！請移到綠色可擺放區域。', 'warn');
        return;
      }
      store.hidePlacementPreview();
      player.placementMode = null;
      ui.setPlacementBanner(null);
      sound.putdown();
      ui.showToast('✅ 已確認新擺放位置（零重疊對齊）！');
      return;
    }

    isLeftMouseDown = true;
    if (player.heldItem && player.heldItem.kind === 'weapon') {
      combat.fireWeapon(player, false);
    } else if (player.heldItem && player.heldItem.kind === 'product') {
      // Holding a product: hold Left Click to slowly lift & charge (escalating shake), release to throw!
      player.isChargingThrow = true;
      player.chargeTime = 0;
    } else if (hoveredInteractable) {
      handleInteract();
    } else if (!player.heldItem) {
      // Empty-handed left click when not interacting -> 3D SLAP!
      if (player.triggerSlap()) {
        combat.performSlap(player);
      }
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button !== 0) return;
    isLeftMouseDown = false;
    if (player.isChargingThrow && player.heldItem && player.heldItem.kind === 'product') {
      const ratio = player.getChargeRatio();
      player.isChargingThrow = false;
      player.chargeTime = 0;
      combat.throwHeldProduct(player, ratio);
    }
  });

  window.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyB' || e.code === 'Tab') {
      e.preventDefault();
      ui.toggleShopPanel();
      return;
    }
    if (!player.isLocked) return;

    if (e.code === 'KeyE') {
      handleInteract();
    } else if (e.code === 'KeyF') {
      if (!player.heldItem) return;
      if (player.heldItem.kind === 'scanner') {
        player.setHeldItem(null);
        store.scannerWorldMesh.visible = true;
        ui.updateHandHud(player);
        ui.showToast('掃碼機已歸還至櫃檯座充！');
      } else if (player.heldItem.kind === 'weapon') {
        const slot = store.weaponRackSlots.find((s) => s.weaponId === player.heldItem.weaponId);
        if (slot) {
          slot.onRack = true;
          slot.mesh.visible = true;
        }
        player.setHeldItem(null);
        ui.updateHandHud(player);
        ui.showToast('武器已放回櫃檯下武器架！');
      } else if (player.heldItem.kind === 'product') {
        player.setHeldItem(null);
        ui.updateHandHud(player);
        ui.showToast('已放下手中商品，恢復空手。');
      }
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

function checkLevelProgression() {
  const cfg = getCurrentLevelConfig();
  if (gameState.level < LEVEL_CONFIGS.length && gameState.cash >= cfg.goal) {
    gameState.level++;
    const nextCfg = getCurrentLevelConfig();
    sound.cashRegister();
    ui.showToast(`🎉 營業額達標！晉升 ${nextCfg.title}！新商品／設施與重型武器已於右上角商店解鎖！`);
    ui.renderShop();
  }
}

const clock = new THREE.Clock();
const chargeBarWrap = document.getElementById('charge-bar-wrap');
const chargeBarFill = document.getElementById('charge-bar-fill');
let hoverTimer = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const levelCfg = getCurrentLevelConfig();

  const hitstop = combat.update(dt);
  if (!hitstop) {
    player.update(dt, store);
    if (isLeftMouseDown && player.isLocked && player.heldItem?.kind === 'weapon') {
      combat.fireWeapon(player, true);
    }
    traffic.update(dt, player, levelCfg);
    customers.update(dt, player, levelCfg);
    store.update(dt, customers.getAllActorPositions(player.position));
    checkLevelProgression();
  }

  if (chargeBarWrap && chargeBarFill) {
    if (player.isChargingThrow && player.heldItem?.kind === 'product') {
      chargeBarWrap.classList.remove('hidden');
      chargeBarFill.style.width = `${Math.round(player.getChargeRatio() * 100)}%`;
    } else if (!chargeBarWrap.classList.contains('hidden')) {
      chargeBarWrap.classList.add('hidden');
      chargeBarFill.style.width = '0%';
    }
  }

  // Throttle hover raycast to 25Hz (every 40ms) for buttery 60fps performance
  hoverTimer += dt;
  if (!player.isLocked) {
    hoveredInteractable = null;
    ui.setInteractPrompt(null);
  } else if (hoverTimer >= 0.04) {
    hoverTimer = 0;
    hoveredInteractable = findHoveredInteractable();
    ui.setInteractPrompt(hoveredInteractable ? hoveredInteractable.meta.label : null);
  }

  ui.updateHud(player, customers.activeBoss, levelCfg);
  ui.updateWorldOverlays(dt, camera, customers.customers);

  renderer.render(scene, camera);
}

init();
