import * as THREE from 'three';
import { PRODUCTS, WEAPONS } from '../core/config.js';
import { createProductMesh } from '../world/propFactory.js';
import { sound } from '../core/audio.js';

export class CombatSystem {
  constructor(scene, storeBuilder, customerSystem, trafficSystem, ui, gameState) {
    this.scene = scene;
    this.store = storeBuilder;
    this.customers = customerSystem;
    this.traffic = trafficSystem;
    this.ui = ui;
    this.state = gameState;

    this.projectiles = []; // thrown products & rockets
    this.particles = [];
    this.beams = [];
    this.fireCooldown = 0;
    this.hitstopTimer = 0;
    this.raycaster = new THREE.Raycaster();
  }

  throwHeldProduct(player, chargeRatio = 0) {
    if (!player.heldItem || player.heldItem.kind !== 'product') return;
    const prod = PRODUCTS.find((p) => p.id === player.heldItem.productId);
    if (!prod) return;

    const { origin, vel } = player.getThrowOriginAndVelocity(chargeRatio);
    const mesh = createProductMesh(prod);
    mesh.position.copy(origin);
    this.scene.add(mesh);

    const finalDamage = Math.round(prod.damage * (1 + chargeRatio * 0.55));
    this.projectiles.push({
      kind: 'product',
      mesh,
      vel,
      damage: finalDamage,
      weight: prod.weight,
      stolenFromCustomerId: player.heldItem.stolenFromCustomerId || null,
      life: 4.5,
    });

    player.setHeldItem(null, false);
    player.triggerThrowFollowThrough();
    player.handRecoil = 0.8 + chargeRatio * 0.5;
    sound.throwWhoosh(chargeRatio);
    this.ui.updateHandHud(player);
  }

  performSlap(player) {
    const dir = new THREE.Vector3();
    player.camera.getWorldDirection(dir);
    const origin = player.camera.position.clone();
    const maxDist = 2.75;
    const slapDamage = 65;

    const slapLines = [
      '靠北你打我臉幹嘛！！',
      '敢搧我巴掌？！我要告你傷害！',
      '啪！好痛喔你是瘋了嗎？！',
      '這間超商店員會動手打人啦！！',
    ];

    // Check police visitor
    if (this.customers.policeVisitor) {
      const pPos = this.customers.policeVisitor.mesh.position.clone().add(new THREE.Vector3(0, 1.35, 0));
      if (this._rayHitsSphere(origin, dir, pPos, 0.9, maxDist)) {
        sound.slapHit();
        player.cameraPunch = 1.0;
        this._triggerHitFeedback(pPos, '#fde047');
        this.ui.showToast('👋💥 你直接一巴掌呼在員警臉上！警察 BOSS 戰即刻開打！', 'danger');
        this.customers.spawnBoss('police');
        return true;
      }
    }

    // Check active BOSS
    if (this.customers.activeBoss) {
      const bPos = this.customers.activeBoss.mesh.position.clone().add(new THREE.Vector3(0, 1.5, 0));
      if (this._rayHitsSphere(origin, dir, bPos, 1.15, maxDist + 0.4)) {
        sound.slapHit();
        player.cameraPunch = 1.0;
        this._triggerHitFeedback(bPos, '#f97316');
        this.customers.damageBoss(slapDamage, false);
        this.ui.spawnSpeechBubble(bPos.clone().add(new THREE.Vector3(0, 0.8, 0)), '你竟敢打我巴掌？！', 2.0, true);
        return true;
      }
    }

    // Check customers
    for (const c of this.customers.customers) {
      const cPos = c.mesh.position.clone().add(new THREE.Vector3(0, 1.35, 0));
      if (this._rayHitsSphere(origin, dir, cPos, 0.88, maxDist)) {
        sound.slapHit();
        player.cameraPunch = 0.9;
        this.hitstopTimer = 0.048;
        this._triggerHitFeedback(cPos, '#fde047');
        // Push customer back from slap force
        const push = dir.clone();
        push.y = 0;
        push.normalize().multiplyScalar(0.55);
        c.mesh.position.add(push);
        this.customers.damageCustomer(c, slapDamage, false);
        this.ui.spawnSpeechBubble(
          c.mesh.position.clone().add(new THREE.Vector3(0, 2.1, 0)),
          slapLines[Math.floor(Math.random() * slapLines.length)],
          2.2,
          true
        );
        return true;
      }
    }

    return false;
  }

  fireWeapon(player, isHold = false) {
    if (!player.heldItem || player.heldItem.kind !== 'weapon') return;
    const w = WEAPONS.find((x) => x.id === player.heldItem.weaponId);
    if (!w) return;
    if (isHold && !w.continuous) return;
    if (this.fireCooldown > 0) return;

    this.fireCooldown = w.fireRate;
    player.handRecoil = w.id === 'rocket' ? 1.5 : 0.7;

    const dir = new THREE.Vector3();
    player.camera.getWorldDirection(dir);
    const origin = player.camera.position.clone().addScaledVector(dir, 0.7).add(new THREE.Vector3(0.15, -0.1, 0));

    if (w.id === 'watergun') {
      sound.waterSquirt();
      this._spawnBeam(origin, origin.clone().addScaledVector(dir, 14), '#38bdf8', 0.14, 0.045);
      this._rayHitEntity(player.camera.position, dir, 15, 0, true);
    } else if (w.id === 'pistol') {
      sound.pistolShot();
      this._spawnBeam(origin, origin.clone().addScaledVector(dir, 30), '#fde047', 0.09, 0.025);
      this._rayHitEntity(player.camera.position, dir, 35, w.damage, false);
    } else if (w.id === 'laser') {
      sound.laserHum();
      this._spawnBeam(origin, origin.clone().addScaledVector(dir, 36), '#22d3ee', 0.12, 0.055);
      this._rayHitEntity(player.camera.position, dir, 38, w.damage, false);
    } else if (w.id === 'rocket') {
      sound.explosion();
      const rocketMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.42, 10).rotateX(Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#f97316', emissiveIntensity: 1.8 })
      );
      rocketMesh.position.copy(origin);
      rocketMesh.lookAt(origin.clone().add(dir));
      this.scene.add(rocketMesh);
      this.projectiles.push({
        kind: 'rocket',
        mesh: rocketMesh,
        vel: dir.clone().multiplyScalar(22),
        damage: w.damage,
        life: 4.0,
      });
    }
  }

  _rayHitEntity(origin, dir, maxDist, damage, isWaterGun) {
    // Check police visitor (attacking police triggers Police BOSS immediately!)
    if (this.customers.policeVisitor) {
      const pPos = this.customers.policeVisitor.mesh.position.clone().add(new THREE.Vector3(0, 1.1, 0));
      if (this._rayHitsSphere(origin, dir, pPos, 0.85, maxDist)) {
        this._triggerHitFeedback(pPos, isWaterGun ? '#38bdf8' : '#ef4444');
        this.ui.showToast('🚨 你竟敢公然襲警！警察 BOSS 戰即刻開打！', 'danger');
        this.customers.spawnBoss('police');
        return;
      }
    }

    // Check active BOSS
    if (this.customers.activeBoss) {
      const bPos = this.customers.activeBoss.mesh.position.clone().add(new THREE.Vector3(0, 1.25, 0));
      if (this._rayHitsSphere(origin, dir, bPos, 1.05, maxDist)) {
        this._triggerHitFeedback(bPos, isWaterGun ? '#38bdf8' : '#f97316');
        this.customers.damageBoss(damage, isWaterGun);
        return;
      }
    }

    // Check customers
    for (const c of this.customers.customers) {
      const cPos = c.mesh.position.clone().add(new THREE.Vector3(0, 1.05, 0));
      if (this._rayHitsSphere(origin, dir, cPos, 0.72, maxDist)) {
        this._triggerHitFeedback(cPos, isWaterGun ? '#38bdf8' : '#fde047');
        this.customers.damageCustomer(c, damage, isWaterGun);
        return;
      }
    }

    // Check illegal parked car
    if (this.traffic.illegalCar && this.traffic.illegalCar.state === 'parked') {
      const carPos = this.traffic.illegalCar.mesh.position.clone().add(new THREE.Vector3(0, 0.9, 0));
      if (this._rayHitsSphere(origin, dir, carPos, 2.2, maxDist)) {
        const res = this.traffic.hitIllegalCar(carPos);
        if (res) {
          this._triggerHitFeedback(carPos, '#38bdf8');
          if (res === 'scared_away') this.state.cash += 120;
        }
      }
    }
  }

  _rayHitsSphere(origin, dir, center, radius, maxDist) {
    const toCenter = center.clone().sub(origin);
    const proj = toCenter.dot(dir);
    if (proj < 0 || proj > maxDist) return false;
    const perpSq = toCenter.lengthSq() - proj * proj;
    return perpSq <= radius * radius;
  }

  _explodeRocket(pos, damage) {
    sound.explosion();
    this._spawnParticles(pos, '#f97316', 28, 9);
    this._spawnParticles(pos, '#fde047', 16, 6);
    this.hitstopTimer = 0.055;
    this.ui.flashHitmarker();

    // Destroy store furniture/shelves in blast radius!
    const destroyedCount = this.store.destroyNear(pos, 4.2);
    if (destroyedCount > 0) {
      this.ui.showToast(`💥 火箭炮炸毀了 ${destroyedCount} 件超商場景物件！可點右上角「🔧 一鍵修復場景」還原`, 'warn');
      this.ui.showRepairButton(true);
    }

    // Splash damage to customers
    for (const c of [...this.customers.customers]) {
      if (c.mesh.position.distanceTo(pos) < 5.5) {
        this.customers.damageCustomer(c, damage, false);
      }
    }
    // Splash damage to BOSS
    if (this.customers.activeBoss && this.customers.activeBoss.mesh.position.distanceTo(pos) < 6.0) {
      this.customers.damageBoss(damage, false);
    }
    // Blast illegal car
    if (this.traffic.illegalCar && this.traffic.illegalCar.mesh.position.distanceTo(pos) < 6.0) {
      this.traffic.illegalCar.hits = 3;
      const res = this.traffic.hitIllegalCar(this.traffic.illegalCar.mesh.position);
      if (res === 'scared_away') this.state.cash += 120;
    }
  }

  _triggerHitFeedback(pos, color) {
    this.ui.flashHitmarker();
    this.hitstopTimer = 0.032; // Crisp micro hitstop
    this._spawnParticles(pos, color, 10, 4.2);
  }

  _spawnBeam(start, end, color, duration, radius) {
    const dist = start.distanceTo(end);
    const geo = new THREE.CylinderGeometry(radius, radius, dist, 8);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(start).lerp(end, 0.5);
    mesh.lookAt(end);
    this.scene.add(mesh);
    this.beams.push({ mesh, life: duration, maxLife: duration });
  }

  _spawnParticles(pos, color, count, speed) {
    const geo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * speed * 0.8 + 1.2, (Math.random() - 0.5) * speed),
        life: 0.45 + Math.random() * 0.35,
      });
    }
  }

  update(dt) {
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return true; // Signals micro hitstop frame
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.kind === 'product') {
        p.vel.y -= 16.0 * dt;
        p.mesh.rotation.x += dt * 7;
        p.mesh.rotation.y += dt * 5;
      }
      p.mesh.position.addScaledVector(p.vel, dt);

      let hit = false;

      // Hit ground or wall bounds
      if (p.mesh.position.y <= 0.12 || Math.abs(p.mesh.position.x) > 27 || p.mesh.position.z < -7.9 || p.mesh.position.z > 21) {
        hit = true;
      }

      // Hit illegal car
      if (!hit && this.traffic.illegalCar && this.traffic.illegalCar.state === 'parked') {
        const res = this.traffic.hitIllegalCar(p.mesh.position);
        if (res) {
          hit = true;
          this._triggerHitFeedback(p.mesh.position, '#38bdf8');
          if (res === 'scared_away') this.state.cash += 120;
        }
      }

      // Hit police visitor
      if (!hit && this.customers.policeVisitor) {
        const pp = this.customers.policeVisitor.mesh.position.clone().add(new THREE.Vector3(0, 1.0, 0));
        if (p.mesh.position.distanceTo(pp) < 0.85) {
          hit = true;
          this._triggerHitFeedback(pp, '#ef4444');
          this.ui.showToast('🚨 你朝警察丟東西！警察 BOSS 戰開打！', 'danger');
          this.customers.spawnBoss('police');
        }
      }

      // Hit BOSS
      if (!hit && this.customers.activeBoss) {
        const bp = this.customers.activeBoss.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0));
        if (p.mesh.position.distanceTo(bp) < 1.05) {
          hit = true;
          sound.hitImpact(p.weight >= 1.0);
          this._triggerHitFeedback(bp, '#f97316');
          this.customers.damageBoss(p.damage, false);
        }
      }

      // Hit customers
      if (!hit) {
        for (const c of this.customers.customers) {
          const cp = c.mesh.position.clone().add(new THREE.Vector3(0, 1.0, 0));
          if (p.mesh.position.distanceTo(cp) < 0.78) {
            hit = true;
            sound.hitImpact(p.weight >= 1.0);
            this._triggerHitFeedback(cp, '#fde047');
            const fromStolen = Boolean(p.stolenFromCustomerId && p.stolenFromCustomerId === c.id);
            this.customers.damageCustomer(c, p.damage, false, fromStolen);
            break;
          }
        }
      }

      if (hit || p.life <= 0) {
        if (p.kind === 'rocket') {
          this._explodeRocket(p.mesh.position.clone(), p.damage);
        } else if (hit) {
          this._spawnParticles(p.mesh.position, '#f8fafc', 6, 3.0);
        }
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Update beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      b.mesh.material.opacity = Math.max(0, b.life / b.maxLife);
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        this.beams.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vel.y -= 14 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    return false;
  }
}
