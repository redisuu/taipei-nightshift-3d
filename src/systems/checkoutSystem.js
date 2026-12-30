import { MEME_LINES } from '../core/config.js';
import { sound } from '../core/audio.js';

export class CheckoutSystem {
  constructor(storeBuilder, customerSystem, ui, gameState) {
    this.store = storeBuilder;
    this.customers = customerSystem;
    this.ui = ui;
    this.state = gameState;
    this.givenChange = 0;
  }

  scanCounterItem(itemMesh, player) {
    if (!player.heldItem || player.heldItem.kind !== 'scanner') {
      this.ui.showToast('請先從櫃檯座充拿起「3D 掃碼機」再掃描商品！（單手單物規則）', 'warn');
      return;
    }
    const info = itemMesh.userData.interactable?.data;
    if (!info) return;
    if (info.scanned) {
      this.ui.showToast('這件商品已經掃描過囉！');
      return;
    }
    const customer = this.customers.customers.find((c) => c.id === info.customerId);
    if (!customer) return;

    info.scanned = true;
    customer.scannedCount++;
    sound.scanBeep();
    player.handRecoil = 1.0;

    // Visual green highlight on scanned item
    itemMesh.scale.multiplyScalar(0.92);
    this.ui.showToast(`✅ 掃碼成功：${info.product.name}（$${info.price}）`);

    if (customer.scannedCount >= customer.basket.length) {
      if (customer.needsMicrowavePrompt && !customer.microwaveHandled) {
        player.exitLock();
        this.ui.openMicrowaveModal(customer, (helped) => {
          customer.microwaveHandled = true;
          if (helped) {
            this.state.cash += 30;
            sound.cashRegister();
            this.ui.showToast('🔥 幫客人微波便當完成！獲得貼心小費 +$30，請開啟收銀機抽屜結帳！');
          } else {
            this.ui.spawnSpeechBubble(
              customer.mesh.position.clone().add({ x: 0, y: 2.1, z: 0 }),
              MEME_LINES.microwaveRefuse[Math.floor(Math.random() * MEME_LINES.microwaveRefuse.length)],
              3.0,
              true
            );
            this.customers.addNegativeReview('你直接嗆客人「叫他自己回家微波」被刷負評！');
          }
        });
      } else {
        this.ui.showToast('所有商品掃描完畢！請按 E 開啟「3D 收銀機抽屜」收錢找零！');
      }
    }
  }

  openRegister(player) {
    const customer = this.customers.getActiveCheckoutCustomer();
    if (!customer) {
      this.ui.showToast('目前櫃檯前沒有正在等待結帳的客人。');
      return;
    }
    if (customer.scannedCount < customer.basket.length) {
      this.ui.showToast(`還有 ${customer.basket.length - customer.scannedCount} 件商品未掃描！請先用掃碼機掃完。`, 'warn');
      return;
    }

    this.store.cashDrawerOpen = true;
    sound.cashRegister();
    this.givenChange = 0;
    player.exitLock();
    this.ui.openRegisterModal(customer, {
      onCollectCash: () => {
        customer.cashCollected = true;
        sound.cashRegister();
        this.ui.updateRegisterModal(customer, this.givenChange);
      },
      onAddChange: (val) => {
        this.givenChange += val;
        this.ui.updateRegisterModal(customer, this.givenChange);
      },
      onClearChange: () => {
        this.givenChange = 0;
        this.ui.updateRegisterModal(customer, this.givenChange);
      },
      onConfirmCheckout: () => {
        const due = customer.paidAmount - customer.totalCost;
        if (this.givenChange === due) {
          this.state.cash += customer.totalCost;
          sound.cashRegister();
          this.ui.showToast(`💵 結帳完成！入帳 +$${customer.totalCost}（找零正確 $${due}）`);
        } else if (this.givenChange < due) {
          // Short-changed customer -> negative review & chance of calling police
          this.state.cash += customer.totalCost + (due - this.givenChange);
          this.customers.addNegativeReview(`你少找客人 $${due - this.givenChange}！客人氣炸客訴！`);
        } else {
          // Over-changed customer -> clerk loses extra money
          const loss = this.givenChange - due;
          this.state.cash = Math.max(0, this.state.cash + customer.totalCost - loss);
          this.ui.showToast(`😅 你多找了 $${loss}，客人笑著跑走了！`, 'warn');
        }
        this.store.cashDrawerOpen = false;
        this.customers.releaseCustomerToLeave(customer);
        this.ui.closeRegisterModal();
      },
      onRefuseChange: () => {
        // Deliberately refuse to give change -> keep full cash & customer calls police!
        this.state.cash += customer.paidAmount;
        this.store.cashDrawerOpen = false;
        this.ui.closeRegisterModal();
        this.ui.spawnSpeechBubble(
          customer.mesh.position.clone().add({ x: 0, y: 2.1, z: 0 }),
          MEME_LINES.noChangeRefuse[Math.floor(Math.random() * MEME_LINES.noChangeRefuse.length)],
          3.2,
          true
        );
        this.customers.releaseCustomerToLeave(customer);
        this.customers.summonPoliceForNoChange();
      },
      onClose: () => {
        this.store.cashDrawerOpen = false;
      },
    });
  }
}
