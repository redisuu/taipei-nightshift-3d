import * as THREE from 'three';
import { createCharacterMesh, createProductMesh, getFaceTexture } from '../world/propFactory.js';
import { PRODUCTS, MEME_LINES } from '../core/config.js';
import { sound } from '../core/audio.js';

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export class CustomerSystem {
  constructor(scene, storeBuilder, ui, gameState) {
    this.scene = scene;
    this.store = storeBuilder;
    this.ui = ui;
    this.state = gameState;

    this.customers = [];
    this.checkoutQueue = []; // Ordered list of customers waiting in line (ONLY index 0 puts items on counter!)
    this.spawnTimer = 2.0;
    this.activeBoss = null;
    this.policeVisitor = null;
    this.nextId = 1;
  }

  update(dt, player, levelConfig) {
    if (!this.activeBoss) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.customers.length < levelConfig.maxCustomers) {
        this._spawnCustomer(levelConfig);
        this.spawnTimer = levelConfig.spawnInterval;
      }
    }

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      this._updateCustomer(c, dt);
      if (c.removed) {
        this._removeFromQueue(c);
        this.customers.splice(i, 1);
      }
    }

    if (this.policeVisitor) {
      this._updatePoliceVisitor(dt, player);
    }

    if (this.activeBoss) {
      this._updateBoss(dt, player);
    }
  }

  _spawnCustomer(levelConfig) {
    const shirts = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4'];
    const mesh = createCharacterMesh({
      role: 'customer',
      shirtColor: pick(shirts),
    });
    const spawnX = Math.random() > 0.5 ? -14 : 14;
    mesh.position.set(spawnX, 0, 6.8);
    this.scene.add(mesh);

    const unlockedProds = PRODUCTS.filter((p) => this.state.unlockedProducts.has(p.id));
    const itemCount = 1 + Math.floor(Math.random() * 3); // 1 to 3 items
    const basket = [];
    for (let k = 0; k < itemCount; k++) {
      basket.push(pick(unlockedProds));
    }

    const wantsSeat = this.state.unlockedFacilities.has('seating_area') && Math.random() < 0.35;
    const customer = {
      id: this.nextId++,
      mesh,
      hp: 1000,
      maxHp: 1000,
      state: 'entering', // entering -> shopping -> walking_to_seat -> sitting -> queueing -> waiting_checkout -> leaving | fleeing
      target: new THREE.Vector3(0, 0, 3.6),
      basket,
      counterMeshes: [],
      itemsPlaced: false,
      scannedCount: 0,
      patience: levelConfig.patience,
      maxPatience: levelConfig.patience,
      warned: false,
      wantsSeat,
      seatTimer: 6.5,
      animPhase: Math.random() * 6,
      removed: false,
      paidAmount: 0,
      totalCost: 0,
      cashCollected: false,
      needsMicrowavePrompt: basket.some((p) => p.needsMicrowave),
      microwaveHandled: false,
    };
    this.customers.push(customer);
  }

  _getQueueSlotPos(queueIndex) {
    // Neat single-file line extending back into the store (+Z), zero crowding!
    return new THREE.Vector3(-4.2, 0, -1.4 + queueIndex * 1.15);
  }

  _sendToQueue(c) {
    if (!this.checkoutQueue.includes(c)) {
      this.checkoutQueue.push(c);
    }
    const idx = this.checkoutQueue.indexOf(c);
    c.state = 'queueing';
    c.target.copy(this._getQueueSlotPos(idx));
  }

  _removeFromQueue(c) {
    const idx = this.checkoutQueue.indexOf(c);
    if (idx === -1) return;
    this.checkoutQueue.splice(idx, 1);
    // Advance everyone behind them neatly!
    this.checkoutQueue.forEach((other, newIdx) => {
      other.target.copy(this._getQueueSlotPos(newIdx));
      if (other.state === 'waiting_in_line') {
        other.state = 'queueing';
      }
    });
  }

  _updateCustomer(c, dt) {
    const parts = c.mesh.userData.parts;
    const speed = c.state === 'fleeing' ? 7.6 : c.state === 'angry_leave' ? 4.4 : 2.8;

    if (c.state === 'fleeing') {
      c.animPhase += dt * 16;
      parts.leftArm.rotation.x = -Math.PI * 0.85 + Math.sin(c.animPhase) * 0.3;
      parts.rightArm.rotation.x = -Math.PI * 0.85 - Math.sin(c.animPhase) * 0.3;
      parts.leftLeg.rotation.x = Math.sin(c.animPhase) * 0.85;
      parts.rightLeg.rotation.x = -Math.sin(c.animPhase) * 0.85;

      if (c.mesh.position.z < 3.6) {
        c.target.set(0, 0, 4.5);
      } else {
        c.target.set(c.fleeExitX || 29, 0, 18.5);
      }
      this._moveToward(c.mesh, c.target, speed, dt);

      if (Math.abs(c.mesh.position.x) > 26.5 || c.mesh.position.z > 20.5) {
        this._cleanupCustomer(c);
      }
      return;
    }

    if (c.state === 'entering') {
      const arrived = this._moveToward(c.mesh, c.target, speed, dt);
      this._walkAnim(c, dt);
      if (arrived) {
        sound.doorChime();
        c.state = 'shopping';
        c.target.set(2.0 + Math.random() * 4.5, 0, -4.5 + Math.random() * 3.5);
      }
    } else if (c.state === 'shopping') {
      const arrived = this._moveToward(c.mesh, c.target, speed, dt);
      this._walkAnim(c, dt);
      if (arrived) {
        if (c.wantsSeat && this.store.seatPositions.length > 0) {
          c.state = 'walking_to_seat';
          c.target.copy(pick(this.store.seatPositions));
        } else {
          this._sendToQueue(c);
        }
      }
    } else if (c.state === 'walking_to_seat') {
      const arrived = this._moveToward(c.mesh, c.target, speed, dt);
      this._walkAnim(c, dt);
      if (arrived) {
        c.state = 'sitting';
        c.mesh.rotation.y = 0;
        parts.phone.visible = true;
        parts.rightArm.rotation.x = -0.95;
        parts.leftLeg.rotation.x = -1.1;
        parts.rightLeg.rotation.x = -1.1;
        this.ui.spawnSpeechBubble(c.mesh.position.clone().add(new THREE.Vector3(0, 2.0, 0)), '坐著滑個 Threads 休息一下～', 2.4);
      }
    } else if (c.state === 'sitting') {
      c.seatTimer -= dt;
      if (c.seatTimer <= 0) {
        parts.phone.visible = false;
        parts.rightArm.rotation.x = 0;
        parts.leftLeg.rotation.x = 0;
        parts.rightLeg.rotation.x = 0;
        this._sendToQueue(c);
      }
    } else if (c.state === 'queueing') {
      const qIdx = this.checkoutQueue.indexOf(c);
      if (qIdx >= 0) c.target.copy(this._getQueueSlotPos(qIdx));
      const arrived = this._moveToward(c.mesh, c.target, speed, dt);
      this._walkAnim(c, dt);
      if (arrived) {
        c.mesh.rotation.y = Math.PI; // Face counter (-Z)
        if (qIdx === 0) {
          c.state = 'waiting_checkout';
          if (!c.itemsPlaced) {
            this._placeItemsOnCounter(c);
          }
        } else {
          c.state = 'waiting_in_line';
        }
      }
    } else if (c.state === 'waiting_in_line') {
      parts.leftLeg.rotation.x = 0;
      parts.rightLeg.rotation.x = 0;
      // If promoted to index 0, walk up to counter and place items!
      if (this.checkoutQueue[0] === c) {
        c.state = 'queueing';
      }
    } else if (c.state === 'waiting_checkout') {
      parts.leftLeg.rotation.x = 0;
      parts.rightLeg.rotation.x = 0;
      c.patience -= dt;
      if (!c.warned && c.patience < c.maxPatience * 0.4) {
        c.warned = true;
        parts.faceMat.map = getFaceTexture('angry');
        this.ui.spawnSpeechBubble(c.mesh.position.clone().add(new THREE.Vector3(0, 2.05, 0)), pick(MEME_LINES.customerWait), 3.0, true);
      }
      if (c.patience <= 0) {
        this.addNegativeReview('客人等結帳太久爆氣給一星負評，大喊叫店長出來！');
        this.ui.spawnSpeechBubble(c.mesh.position.clone().add(new THREE.Vector3(0, 2.05, 0)), '等超久！一星負評！叫你們店長出來！', 3.0, true);
        this.releaseCustomerToLeave(c);
      }
    } else if (c.state === 'leaving' || c.state === 'angry_leave') {
      const arrived = this._moveToward(c.mesh, c.target, speed, dt);
      this._walkAnim(c, dt);
      if (arrived) {
        if (c.mesh.position.z < 5.5) {
          c.target.set(Math.random() > 0.5 ? 24 : -24, 0, 7.2);
        } else {
          this._cleanupCustomer(c);
        }
      }
    }
  }

  _placeItemsOnCounter(c) {
    c.itemsPlaced = true;
    let total = 0;
    // Wide non-overlapping spacing on the counter top: each item separated by 0.44m!
    const startX = -4.65;
    c.basket.forEach((prod, idx) => {
      const price = this.state.prices[prod.id] ?? prod.basePrice;
      total += price;
      const pm = createProductMesh(prod);
      pm.position.set(startX + idx * 0.44, 1.03, -2.5);
      pm.userData.interactable = {
        type: 'counter_item',
        label: `【掃碼機】掃描 ${prod.name}（$${price}）｜【空手】拿起來砸客人`,
        data: { customerId: c.id, itemIndex: idx, scanned: false, price, product: prod },
      };
      this.scene.add(pm);
      this.store.interactables.push(pm);
      c.counterMeshes.push(pm);
    });
    c.totalCost = total;
    const bills = [100, 200, 500, 1000];
    c.paidAmount = bills.find((b) => b >= total) || Math.ceil(total / 100) * 100;
  }

  // Player steals/picks up a customer's checkout item right off the counter!
  stealCounterItem(itemMesh) {
    const info = itemMesh.userData.interactable?.data;
    if (!info) return null;
    const customer = this.customers.find((c) => c.id === info.customerId);
    this.scene.remove(itemMesh);
    const iIdx = this.store.interactables.indexOf(itemMesh);
    if (iIdx >= 0) this.store.interactables.splice(iIdx, 1);

    if (customer) {
      const cIdx = customer.counterMeshes.indexOf(itemMesh);
      if (cIdx >= 0) customer.counterMeshes.splice(cIdx, 1);
      // Adjust remaining basket count if needed
      if (!info.scanned) {
        customer.totalCost = Math.max(0, customer.totalCost - info.price);
      }
      this.ui.spawnSpeechBubble(customer.mesh.position.clone().add(new THREE.Vector3(0, 2.05, 0)), '欸！那是我的結帳商品你拿走幹嘛？！', 2.4, true);
    }
    return { productId: info.product.id, customerId: info.customerId };
  }

  angerCustomerAndLeave(c, line = '靠北拿我要結帳的東西砸我？！神經病我走了！') {
    if (!c || c.state === 'fleeing' || c.state === 'angry_leave') return;
    c.mesh.userData.parts.faceMat.map = getFaceTexture('angry');
    this.ui.spawnSpeechBubble(c.mesh.position.clone().add(new THREE.Vector3(0, 2.1, 0)), line, 3.0, true);
    this.addNegativeReview('你拿客人的結帳商品砸他，客人氣到直接跑走給負評！');
    this._clearCounterMeshes(c);
    this._removeFromQueue(c);
    c.state = 'angry_leave';
    c.target.set(0, 0, 4.4);
  }

  getActiveCheckoutCustomer() {
    const front = this.checkoutQueue[0];
    if (front && front.state === 'waiting_checkout') return front;
    return this.customers.find((c) => c.state === 'waiting_checkout') || null;
  }

  releaseCustomerToLeave(c) {
    this._clearCounterMeshes(c);
    this._removeFromQueue(c);
    c.state = 'leaving';
    c.target.set(0, 0, 4.4);
  }

  _clearCounterMeshes(c) {
    for (const m of c.counterMeshes) {
      this.scene.remove(m);
      const idx = this.store.interactables.indexOf(m);
      if (idx >= 0) this.store.interactables.splice(idx, 1);
    }
    c.counterMeshes = [];
  }

  damageCustomer(c, amount, isWaterGun = false, fromStolenCheckoutItem = false) {
    if (isWaterGun) {
      this.ui.spawnSpeechBubble(c.mesh.position.clone().add(new THREE.Vector3(0, 2.05, 0)), pick(MEME_LINES.watergunHumiliate), 2.6, true);
      this.ui.spawnDamageNumber(c.mesh.position.clone().add(new THREE.Vector3(0, 1.7, 0)), '0 (羞辱!)');
      return;
    }

    c.hp = Math.max(0, c.hp - amount);
    this.ui.spawnDamageNumber(c.mesh.position.clone().add(new THREE.Vector3(0, 1.7, 0)), `-${amount}`);

    if (c.hp <= 0) {
      this.ui.showToast('💥 顧客直接被打到原地登出！');
      this._cleanupCustomer(c);
      return;
    }

    if (c.hp <= 500 && c.state !== 'fleeing') {
      this._clearCounterMeshes(c);
      this._removeFromQueue(c);
      c.state = 'fleeing';
      c.fleeExitX = Math.random() > 0.5 ? 29 : -29;
      c.mesh.userData.parts.faceMat.map = getFaceTexture('scared');
      this.ui.spawnSpeechBubble(c.mesh.position.clone().add(new THREE.Vector3(0, 2.1, 0)), pick(MEME_LINES.customerFlee), 3.2, true);
      return;
    }

    // If clerk threw the customer's own checkout product at them, they get furious and storm off!
    if (fromStolenCheckoutItem) {
      this.angerCustomerAndLeave(c);
    }
  }

  addNegativeReview(reason) {
    this.state.negativeReviews++;
    this.ui.showToast(`⭐ ${reason}（負評 ${this.state.negativeReviews}/5）`, 'danger');
    if (this.state.negativeReviews >= 5 && !this.activeBoss) {
      this.spawnBoss('manager');
    }
  }

  summonPoliceForNoChange() {
    if (this.policeVisitor || this.activeBoss) return;
    sound.alarm();
    this.ui.showToast('🚨 客人報警了！大安分局員警正在趕往現場！', 'danger');
    const mesh = createCharacterMesh({ role: 'police', scale: 1.08 });
    mesh.position.set(0, 0, 7.5);
    this.scene.add(mesh);
    this.policeVisitor = { mesh, target: new THREE.Vector3(-2.0, 0, -1.2), arrived: false, animPhase: 0 };
  }

  _updatePoliceVisitor(dt, player) {
    const pv = this.policeVisitor;
    const arrived = this._moveToward(pv.mesh, pv.target, 3.8, dt);
    this._walkAnim(pv, dt);
    if (arrived && !pv.arrived) {
      pv.arrived = true;
      player.exitLock();
      this.ui.openPoliceFineModal();
    }
  }

  dismissPoliceVisitor() {
    if (!this.policeVisitor) return;
    this.scene.remove(this.policeVisitor.mesh);
    this.policeVisitor = null;
  }

  spawnBoss(kind = 'manager') {
    if (this.activeBoss) return;
    if (kind === 'police' && this.policeVisitor) {
      this.dismissPoliceVisitor();
    }
    const maxHp = kind === 'manager' ? 2500 : 3000;
    const mesh = createCharacterMesh({ role: kind, scale: 1.28 });
    mesh.position.set(0, 0, 5.2);
    this.scene.add(mesh);
    sound.alarm();

    this.activeBoss = {
      kind,
      name: kind === 'manager' ? '🔥 爆怒超商店長 BOSS' : '🚨 台北大安分局 警察 BOSS',
      mesh,
      hp: maxHp,
      maxHp,
      attackCd: 1.5,
      animPhase: 0,
    };

    this.ui.showToast(`⚠️ ${this.activeBoss.name} 登場！提示：後續關卡可在商店解鎖重型武器對抗 BOSS！`, 'danger');
    this.ui.spawnSpeechBubble(
      mesh.position.clone().add(new THREE.Vector3(0, 2.5, 0)),
      pick(kind === 'manager' ? MEME_LINES.managerBoss : MEME_LINES.policeBoss),
      3.5,
      true
    );
  }

  damageBoss(amount, isWaterGun = false) {
    if (!this.activeBoss) return;
    if (isWaterGun) {
      this.ui.spawnSpeechBubble(this.activeBoss.mesh.position.clone().add(new THREE.Vector3(0, 2.4, 0)), '你拿水槍噴我？給我受死！', 2.2, true);
      return;
    }
    this.activeBoss.hp = Math.max(0, this.activeBoss.hp - amount);
    this.ui.spawnDamageNumber(this.activeBoss.mesh.position.clone().add(new THREE.Vector3(0, 2.1, 0)), `-${amount}`);
    if (this.activeBoss.hp <= 0) {
      const reward = this.activeBoss.kind === 'manager' ? 500 : 800;
      this.state.cash += reward;
      this.state.negativeReviews = 0;
      this.ui.showToast(`🏆 成功擊退 ${this.activeBoss.name}！獲得戰利品獎金 +$${reward}！`);
      this.scene.remove(this.activeBoss.mesh);
      this.activeBoss = null;
    }
  }

  _updateBoss(dt, player) {
    const b = this.activeBoss;
    const targetPos = new THREE.Vector3(player.position.x, 0, player.position.z);
    this._moveToward(b.mesh, targetPos, 3.6, dt);
    this._walkAnim(b, dt);

    b.attackCd -= dt;
    const dist = b.mesh.position.distanceTo(targetPos);
    if (dist < 1.65 && b.attackCd <= 0) {
      b.attackCd = 1.4;
      sound.hitImpact(true);
      player.hp = Math.max(0, player.hp - 25);
      const pushDir = targetPos.clone().sub(b.mesh.position).normalize().multiplyScalar(8);
      player.applyKnockback(pushDir);
      this.ui.showToast(`💥 被 ${b.name} 痛扁！剩餘血量 ${player.hp}%`, 'danger');
      if (player.hp <= 0) {
        player.exitLock();
        this.ui.openDefeatModal(b.name);
      }
    }
  }

  resetAll() {
    for (const c of this.customers) this._cleanupCustomer(c);
    this.customers = [];
    this.checkoutQueue = [];
    this.dismissPoliceVisitor();
    if (this.activeBoss) {
      this.scene.remove(this.activeBoss.mesh);
      this.activeBoss = null;
    }
  }

  _cleanupCustomer(c) {
    this._clearCounterMeshes(c);
    this._removeFromQueue(c);
    this.scene.remove(c.mesh);
    c.removed = true;
  }

  _moveToward(mesh, target, speed, dt) {
    const dx = target.x - mesh.position.x;
    const dz = target.z - mesh.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.25) return true;
    mesh.position.x += (dx / dist) * Math.min(dist, speed * dt);
    mesh.position.z += (dz / dist) * Math.min(dist, speed * dt);
    mesh.rotation.y = Math.atan2(dx, dz);
    return false;
  }

  _walkAnim(entity, dt) {
    entity.animPhase = (entity.animPhase || 0) + dt * 8;
    const p = entity.mesh.userData.parts;
    if (!p) return;
    p.leftLeg.rotation.x = Math.sin(entity.animPhase) * 0.55;
    p.rightLeg.rotation.x = -Math.sin(entity.animPhase) * 0.55;
    p.leftArm.rotation.x = -Math.sin(entity.animPhase) * 0.45;
    p.rightArm.rotation.x = Math.sin(entity.animPhase) * 0.45;
  }

  getAllActorPositions(playerPos) {
    const arr = [playerPos];
    for (const c of this.customers) arr.push(c.mesh.position);
    if (this.activeBoss) arr.push(this.activeBoss.mesh.position);
    if (this.policeVisitor) arr.push(this.policeVisitor.mesh.position);
    return arr;
  }
}
