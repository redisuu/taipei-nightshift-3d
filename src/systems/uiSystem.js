import * as THREE from 'three';
import { PRODUCTS, FACILITIES, WEAPONS, LEVEL_CONFIGS } from '../core/config.js';
import { drawParodyMagazinePage } from '../core/textures.js';

export class UISystem {
  constructor(gameState, callbacks) {
    this.state = gameState;
    this.cb = callbacks;
    this.activeShopTab = 'products';
    this.magPage = 0;
    this.bubbles = [];
    this.hpBars = new Map();

    this.el = {
      loading: document.getElementById('loading-screen'),
      loadingBar: document.getElementById('loading-bar'),
      loadingPercent: document.getElementById('loading-percent'),
      loadingStatus: document.getElementById('loading-status'),
      pauseOverlay: document.getElementById('pause-overlay'),
      btnResume: document.getElementById('btn-resume'),
      crosshair: document.getElementById('crosshair'),
      hitmarker: document.getElementById('hitmarker'),
      interactPrompt: document.getElementById('interact-prompt'),
      interactText: document.getElementById('interact-text'),
      hudTopLeft: document.getElementById('hud-top-left'),
      hudCash: document.getElementById('hud-cash'),
      hudLevel: document.getElementById('hud-level'),
      hudGoal: document.getElementById('hud-goal'),
      hudNeg: document.getElementById('hud-neg'),
      hudPlayerHp: document.getElementById('hud-player-hp'),
      hudHand: document.getElementById('hud-hand'),
      hudHandName: document.getElementById('hud-hand-name'),
      hudHandHint: document.getElementById('hud-hand-hint'),
      bossHud: document.getElementById('boss-hud'),
      bossName: document.getElementById('boss-name'),
      bossHpText: document.getElementById('boss-hp-text'),
      bossBarFill: document.getElementById('boss-bar-fill'),
      placementBanner: document.getElementById('placement-banner'),
      placementTargetName: document.getElementById('placement-target-name'),
      storePanelWrapper: document.getElementById('store-panel-wrapper'),
      btnToggleShop: document.getElementById('btn-toggle-shop'),
      btnCloseShop: document.getElementById('btn-close-shop'),
      btnRepairScene: document.getElementById('btn-repair-scene'),
      shopPanel: document.getElementById('shop-panel'),
      shopLevelDesc: document.getElementById('shop-level-desc'),
      shopContent: document.getElementById('shop-content'),
      toastContainer: document.getElementById('toast-container'),
      worldOverlay: document.getElementById('world-overlay'),
      registerModal: document.getElementById('register-modal'),
      regTotal: document.getElementById('reg-total'),
      regPaid: document.getElementById('reg-paid'),
      regDue: document.getElementById('reg-due'),
      regGiven: document.getElementById('reg-given'),
      btnRegCollect: document.getElementById('btn-reg-collect'),
      btnRegConfirm: document.getElementById('btn-reg-confirm'),
      btnRegRefuse: document.getElementById('btn-reg-refuse'),
      btnCloseRegister: document.getElementById('btn-close-register'),
      btnRegClear: document.getElementById('btn-reg-clear'),
      microwaveModal: document.getElementById('microwave-modal'),
      btnMicroYes: document.getElementById('btn-micro-yes'),
      btnMicroNo: document.getElementById('btn-micro-no'),
      policeFineModal: document.getElementById('police-fine-modal'),
      btnPayFine: document.getElementById('btn-pay-fine'),
      btnRefuseFine: document.getElementById('btn-refuse-fine'),
      magazineModal: document.getElementById('magazine-modal'),
      magCanvas: document.getElementById('mag-canvas'),
      magPageLabel: document.getElementById('mag-page-label'),
      btnMagPrev: document.getElementById('btn-mag-prev'),
      btnMagNext: document.getElementById('btn-mag-next'),
      btnCloseMag: document.getElementById('btn-close-mag'),
      defeatModal: document.getElementById('defeat-modal'),
      defeatTitle: document.getElementById('defeat-title'),
      btnRetryLevel: document.getElementById('btn-retry-level'),
    };

    this._bindEvents();
  }

  _bindEvents() {
    this.el.btnResume.addEventListener('click', () => this.cb.onResume());
    this.el.btnToggleShop.addEventListener('click', () => this.toggleShopPanel());
    this.el.btnCloseShop.addEventListener('click', () => this.setShopOpen(false));
    this.el.btnRepairScene.addEventListener('click', () => this.cb.onRepairScene());

    document.querySelectorAll('.shop-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.shop-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeShopTab = btn.dataset.tab;
        this.renderShop();
      });
    });

    this.el.btnMagPrev.addEventListener('click', () => {
      this.magPage = (this.magPage + 3) % 4;
      this._renderMagazine();
    });
    this.el.btnMagNext.addEventListener('click', () => {
      this.magPage = (this.magPage + 1) % 4;
      this._renderMagazine();
    });
    this.el.btnCloseMag.addEventListener('click', () => {
      this.el.magazineModal.classList.add('hidden');
      this.cb.onResume();
    });

    this.el.btnPayFine.addEventListener('click', () => {
      this.el.policeFineModal.classList.add('hidden');
      this.cb.onPayPoliceFine();
    });
    this.el.btnRefuseFine.addEventListener('click', () => {
      this.el.policeFineModal.classList.add('hidden');
      this.cb.onRefusePoliceFine();
    });

    this.el.btnRetryLevel.addEventListener('click', () => {
      this.el.defeatModal.classList.add('hidden');
      this.cb.onRetryLevel();
    });
  }

  setLoading(percent, statusText) {
    this.el.loadingBar.style.width = `${percent}%`;
    this.el.loadingPercent.textContent = `${Math.round(percent)}%`;
    if (statusText) this.el.loadingStatus.textContent = statusText;
  }

  finishLoading() {
    this.el.loading.classList.add('hidden');
    this.el.pauseOverlay.classList.remove('hidden');
    this.el.hudTopLeft.classList.remove('hidden');
    this.el.hudHand.classList.remove('hidden');
    this.el.storePanelWrapper.classList.remove('hidden');
    this.renderShop();
  }

  onPointerLockChange(locked) {
    const anyModalOpen =
      !this.el.registerModal.classList.contains('hidden') ||
      !this.el.microwaveModal.classList.contains('hidden') ||
      !this.el.policeFineModal.classList.contains('hidden') ||
      !this.el.magazineModal.classList.contains('hidden') ||
      !this.el.defeatModal.classList.contains('hidden') ||
      !this.el.shopPanel.classList.contains('collapsed');

    if (locked) {
      this.el.pauseOverlay.classList.add('hidden');
      this.el.crosshair.classList.remove('hidden');
    } else {
      this.el.crosshair.classList.add('hidden');
      if (!anyModalOpen) {
        this.el.pauseOverlay.classList.remove('hidden');
      }
    }
  }

  toggleShopPanel() {
    const isCollapsed = this.el.shopPanel.classList.contains('collapsed');
    this.setShopOpen(isCollapsed);
  }

  setShopOpen(open) {
    if (open) {
      this.cb.onExitLock();
      this.el.pauseOverlay.classList.add('hidden');
      this.el.shopPanel.classList.remove('collapsed');
      this.renderShop();
    } else {
      this.el.shopPanel.classList.add('collapsed');
      this.cb.onResume();
    }
  }

  showRepairButton(visible) {
    this.el.btnRepairScene.classList.toggle('hidden', !visible);
  }

  setPlacementBanner(placement) {
    if (placement) {
      this.el.placementTargetName.textContent = placement.name;
      this.el.placementBanner.classList.remove('hidden');
    } else {
      this.el.placementBanner.classList.add('hidden');
    }
  }

  updateHud(player, activeBoss, levelCfg) {
    this.el.hudCash.textContent = `$${this.state.cash}`;
    this.el.hudLevel.textContent = `${this.state.level}`;
    this.el.hudGoal.textContent = `目標 $${levelCfg.goal}`;
    this.el.hudNeg.textContent = `${this.state.negativeReviews} / 5`;
    this.el.hudPlayerHp.style.width = `${Math.max(0, player.hp)}%`;
    this.el.shopLevelDesc.textContent = levelCfg.title;

    if (activeBoss) {
      this.el.bossHud.classList.remove('hidden');
      this.el.bossName.textContent = activeBoss.name;
      this.el.bossHpText.textContent = `${activeBoss.hp} / ${activeBoss.maxHp}`;
      this.el.bossBarFill.style.width = `${(activeBoss.hp / activeBoss.maxHp) * 100}%`;
    } else {
      this.el.bossHud.classList.add('hidden');
    }
  }

  updateHandHud(player) {
    const info = player.getHeldLabel();
    this.el.hudHandName.textContent = info.name;
    this.el.hudHandHint.textContent = info.hint;
  }

  setInteractPrompt(text) {
    if (!text) {
      this.el.interactPrompt.classList.add('hidden');
    } else {
      this.el.interactText.textContent = text;
      this.el.interactPrompt.classList.remove('hidden');
    }
  }

  flashHitmarker() {
    this.el.hitmarker.classList.add('active');
    clearTimeout(this._hmTimer);
    this._hmTimer = setTimeout(() => this.el.hitmarker.classList.remove('active'), 110);
  }

  showToast(msg, variant = 'normal') {
    const div = document.createElement('div');
    div.className = `toast ${variant}`;
    div.textContent = msg;
    this.el.toastContainer.appendChild(div);
    setTimeout(() => div.remove(), 4200);
  }

  renderShop() {
    const c = this.el.shopContent;
    c.innerHTML = '';

    if (this.activeShopTab === 'products') {
      for (const p of PRODUCTS) {
        const unlocked = this.state.unlockedProducts.has(p.id);
        const price = this.state.prices[p.id] ?? p.basePrice;
        const canLevel = this.state.level >= p.unlockLevel;
        const div = document.createElement('div');
        div.className = 'shop-item';
        div.innerHTML = `
          <div class="shop-item-top">
            <span class="shop-item-title">${p.name}</span>
            <span class="shop-item-meta">投擲傷害 ${p.damage}｜重 ${p.weight}kg</span>
          </div>
          <div class="shop-item-meta">${p.needsMicrowave ? '🍱 需微波（可選幫微波或開嗆）' : '🛍️ 貨架／冰箱常駐商品'}</div>
          <div class="shop-item-actions">
            ${
              unlocked
                ? `<div class="price-ctrl">
                     <span>售價：</span>
                     <button data-act="dec" data-id="${p.id}">-</button>
                     <strong>$${price}</strong>
                     <button data-act="inc" data-id="${p.id}">+</button>
                   </div>
                   <span class="shop-item-meta">已上架</span>`
                : `<span class="shop-item-meta">需 Lv.${p.unlockLevel}</span>
                   <button class="mini-btn" data-act="unlock_prod" data-id="${p.id}" ${!canLevel || this.state.cash < p.unlockCost ? 'disabled' : ''}>進貨解鎖 $${p.unlockCost}</button>`
            }
          </div>
        `;
        c.appendChild(div);
      }
    } else if (this.activeShopTab === 'facilities') {
      // Allow moving already unlocked shelves/facilities
      const moveRow = document.createElement('div');
      moveRow.className = 'shop-item';
      moveRow.innerHTML = `
        <div class="shop-item-top"><span class="shop-item-title">📦 自由調整貨架／設施位置</span></div>
        <div class="shop-item-meta">點擊下方按鈕進入擺放模式，可任意移動並按 R 旋轉 90°</div>
        <div class="shop-item-actions" style="flex-wrap:wrap;justify-content:flex-start;">
          <button class="mini-btn blue" data-act="move" data-id="shelf_1">移動 主貨架#1</button>
          ${this.state.unlockedFacilities.has('extra_shelf_1') ? '<button class="mini-btn blue" data-act="move" data-id="extra_shelf_1">移動 貨架#2</button>' : ''}
          ${this.state.unlockedFacilities.has('extra_shelf_2') ? '<button class="mini-btn blue" data-act="move" data-id="extra_shelf_2">移動 貨架#3</button>' : ''}
          ${this.state.unlockedFacilities.has('seating_area') ? '<button class="mini-btn blue" data-act="move" data-id="seating_area">移動 休息區</button>' : ''}
          ${this.state.unlockedFacilities.has('magazine_rack') ? '<button class="mini-btn blue" data-act="move" data-id="magazine_rack">移動 雜誌架</button>' : ''}
        </div>
      `;
      c.appendChild(moveRow);

      for (const f of FACILITIES) {
        const owned = this.state.unlockedFacilities.has(f.id);
        const canLevel = this.state.level >= f.unlockLevel;
        const div = document.createElement('div');
        div.className = 'shop-item';
        div.innerHTML = `
          <div class="shop-item-top">
            <span class="shop-item-title">${f.name}</span>
            <span class="shop-item-meta">Lv.${f.unlockLevel} 解鎖</span>
          </div>
          <div class="shop-item-meta">${f.desc}</div>
          <div class="shop-item-actions">
            <span class="shop-item-meta">${owned ? '✅ 已購入並啟用' : `費用 $${f.cost}`}</span>
            ${owned ? '' : `<button class="mini-btn" data-act="buy_fac" data-id="${f.id}" ${!canLevel || this.state.cash < f.cost ? 'disabled' : ''}>購買 $${f.cost}</button>`}
          </div>
        `;
        c.appendChild(div);
      }
    } else if (this.activeShopTab === 'weapons') {
      for (const w of WEAPONS) {
        const owned = this.state.unlockedWeapons.has(w.id);
        const canLevel = this.state.level >= w.unlockLevel;
        const div = document.createElement('div');
        div.className = 'shop-item';
        div.innerHTML = `
          <div class="shop-item-top">
            <span class="shop-item-title">${w.name}</span>
            <span class="shop-item-meta">Lv.${w.unlockLevel} 解鎖</span>
          </div>
          <div class="shop-item-meta">${w.desc}</div>
          <div class="shop-item-actions">
            <span class="shop-item-meta">${owned ? '✅ 已放上櫃檯下實體武器架' : `售價 $${w.cost}`}</span>
            ${owned ? '' : `<button class="mini-btn orange" data-act="buy_wpn" data-id="${w.id}" ${!canLevel || this.state.cash < w.cost ? 'disabled' : ''}>購買 $${w.cost}</button>`}
          </div>
        `;
        c.appendChild(div);
      }
    }

    // Delegate clicks
    c.querySelectorAll('button[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.act;
        const id = btn.dataset.id;
        this.cb.onShopAction(act, id);
        this.renderShop();
      });
    });
  }

  openRegisterModal(customer, handlers) {
    this._regHandlers = handlers;
    this.el.registerModal.classList.remove('hidden');
    this.updateRegisterModal(customer, 0);

    // Bind once cleanly via onclick overrides
    this.el.btnRegCollect.onclick = () => handlers.onCollectCash();
    this.el.btnRegConfirm.onclick = () => handlers.onConfirmCheckout();
    this.el.btnRegRefuse.onclick = () => handlers.onRefuseChange();
    this.el.btnRegClear.onclick = () => handlers.onClearChange();
    this.el.btnCloseRegister.onclick = () => {
      this.closeRegisterModal();
      handlers.onClose();
    };
    document.querySelectorAll('.ntd-btn[data-val]').forEach((btn) => {
      btn.onclick = () => handlers.onAddChange(Number(btn.dataset.val));
    });
  }

  updateRegisterModal(customer, givenChange) {
    const due = Math.max(0, customer.paidAmount - customer.totalCost);
    this.el.regTotal.textContent = `$${customer.totalCost}`;
    this.el.regPaid.textContent = `$${customer.paidAmount}`;
    this.el.regDue.textContent = `$${due}`;
    this.el.regGiven.textContent = `$${givenChange}`;
    this.el.btnRegCollect.disabled = customer.cashCollected;
    this.el.btnRegCollect.textContent = customer.cashCollected ? '✅ 已收取客人現金' : '1. 收取客人現金';
    this.el.btnRegConfirm.disabled = !customer.cashCollected;
  }

  closeRegisterModal() {
    this.el.registerModal.classList.add('hidden');
    this.cb.onResume();
  }

  openMicrowaveModal(customer, onDone) {
    this.el.microwaveModal.classList.remove('hidden');
    this.el.btnMicroYes.onclick = () => {
      this.el.microwaveModal.classList.add('hidden');
      onDone(true);
      this.cb.onResume();
    };
    this.el.btnMicroNo.onclick = () => {
      this.el.microwaveModal.classList.add('hidden');
      onDone(false);
      this.cb.onResume();
    };
  }

  openPoliceFineModal() {
    this.el.policeFineModal.classList.remove('hidden');
  }

  openMagazineModal() {
    this.magPage = 0;
    this._renderMagazine();
    this.el.magazineModal.classList.remove('hidden');
  }

  _renderMagazine() {
    drawParodyMagazinePage(this.el.magCanvas, this.magPage);
    this.el.magPageLabel.textContent = `第 ${this.magPage + 1} / 4 頁`;
  }

  openDefeatModal(bossName) {
    this.el.defeatTitle.textContent = `💀 你被 ${bossName} 擊倒了！`;
    this.el.defeatModal.classList.remove('hidden');
  }

  spawnSpeechBubble(worldPos, text, duration = 2.5, angry = false) {
    const el = document.createElement('div');
    el.className = `speech-bubble ${angry ? 'angry' : ''}`;
    el.textContent = text;
    this.el.worldOverlay.appendChild(el);
    this.bubbles.push({ el, pos: new THREE.Vector3(worldPos.x, worldPos.y, worldPos.z), life: duration });
  }

  spawnDamageNumber(worldPos, text) {
    const el = document.createElement('div');
    el.className = 'dmg-float';
    el.textContent = text;
    this.el.worldOverlay.appendChild(el);
    this.bubbles.push({ el, pos: new THREE.Vector3(worldPos.x, worldPos.y, worldPos.z), life: 0.8 });
  }

  updateWorldOverlays(dt, camera, customers) {
    const halfW = window.innerWidth * 0.5;
    const halfH = window.innerHeight * 0.5;
    if (!this._projVec) this._projVec = new THREE.Vector3();

    // Update speech bubbles & damage numbers using GPU translate3d (zero layout thrashing!)
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.life -= dt;
      if (b.life <= 0) {
        b.el.remove();
        this.bubbles.splice(i, 1);
        continue;
      }
      this._projVec.copy(b.pos).project(camera);
      if (this._projVec.z > 1) {
        b.el.style.display = 'none';
      } else {
        b.el.style.display = 'block';
        const sx = (this._projVec.x * halfW + halfW).toFixed(1);
        const sy = (-this._projVec.y * halfH + halfH).toFixed(1);
        b.el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
        b.el.style.left = '0px';
        b.el.style.top = '0px';
      }
    }

    // Update customer 1000 HP bars
    const activeIds = new Set();
    for (const c of customers) {
      activeIds.add(c.id);
      let bar = this.hpBars.get(c.id);
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'entity-hp-bar';
        bar.innerHTML = '<div class="entity-hp-fill"></div>';
        this.el.worldOverlay.appendChild(bar);
        this.hpBars.set(c.id, bar);
      }
      this._projVec.set(c.mesh.position.x, c.mesh.position.y + 1.98, c.mesh.position.z).project(camera);
      const distSq = camera.position.distanceToSquared(c.mesh.position);
      if (this._projVec.z > 1 || distSq > 400) {
        bar.style.display = 'none';
      } else {
        bar.style.display = 'block';
        const sx = (this._projVec.x * halfW + halfW).toFixed(1);
        const sy = (-this._projVec.y * halfH + halfH).toFixed(1);
        bar.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
        bar.style.left = '0px';
        bar.style.top = '0px';
        const fill = bar.firstChild;
        const pct = Math.max(0, (c.hp / c.maxHp) * 100);
        fill.style.width = `${pct}%`;
        fill.style.background = c.hp <= 500 ? '#ef4444' : '#22c55e';
      }
    }
    for (const [id, bar] of this.hpBars.entries()) {
      if (!activeIds.has(id)) {
        bar.remove();
        this.hpBars.delete(id);
      }
    }
  }
}
