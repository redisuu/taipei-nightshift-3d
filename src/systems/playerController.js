import * as THREE from 'three';
import {
  createProductMesh,
  createScannerMesh,
  createWeaponMesh,
  createPlayerHandMesh,
} from '../world/propFactory.js';
import { PRODUCTS, WEAPONS } from '../core/config.js';
import { sound } from '../core/audio.js';

export class PlayerController {
  constructor(camera, domElement, scene, collision) {
    this.camera = camera;
    this.domElement = domElement;
    this.scene = scene;
    this.collision = collision;

    // Spawn behind L-counter facing +Z toward counter, shelves & front door
    this.position = new THREE.Vector3(-4.8, 1.65, -4.4);
    this.yaw = Math.PI - 0.18;
    this.pitch = -0.08;
    this.velocity = new THREE.Vector3();
    this.knockback = new THREE.Vector3();
    this.keys = {};
    this.isLocked = false;
    this.hp = 100;
    this.maxHp = 100;

    // Adjustable mouse sensitivity (persisted in localStorage)
    const savedSens = Number(localStorage.getItem('taipei_mouse_sens'));
    this.sensitivityScale = Number.isFinite(savedSens) && savedSens >= 0.3 && savedSens <= 3.5 ? savedSens : 1.0;

    // Strict Single-Hand Rule
    this.heldItem = null;
    this.handRoot = new THREE.Group();
    this.camera.add(this.handRoot);
    this.handRecoil = 0;
    this.bobTime = 0;

    // Smooth Pickup Animation (0 -> 1 over 0.28s)
    this.pickupAnim = 1;

    // Empty-Hand 3D Slap Animation
    this.slapAnim = 1; // 1 = idle, 0..1 = active slap
    this.slapCooldown = 0;
    this.cameraPunch = 0;
    this.emptyHandMesh = createPlayerHandMesh();
    this.emptyHandMesh.position.set(0.36, -0.34, -0.45);
    this.emptyHandMesh.rotation.set(0.25, -0.2, 0.15);
    this.handRoot.add(this.emptyHandMesh);

    // Left-Click Charge-to-Throw state (0.0 to 1.0)
    this.isChargingThrow = false;
    this.chargeTime = 0;
    this.maxChargeTime = 1.15;
    this.throwFollowAnim = 1;
    this.trajectoryLine = this._createTrajectoryLine();
    this.scene.add(this.trajectoryLine);

    this.placementMode = null;

    this._bindEvents();
    this._syncCamera();
  }

  setSensitivityScale(val) {
    this.sensitivityScale = Math.max(0.3, Math.min(3.5, Number(val) || 1.0));
    try {
      localStorage.setItem('taipei_mouse_sens', String(this.sensitivityScale));
    } catch (_) {}
  }

  _createTrajectoryLine() {
    const pts = [];
    for (let i = 0; i < 26; i++) pts.push(new THREE.Vector3());
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geo, mat);
    line.visible = false;
    return line;
  }

  _bindEvents() {
    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement === this.domElement;
      if (!this.isLocked) {
        this.isChargingThrow = false;
        this.chargeTime = 0;
      }
      if (this.onLockChange) this.onLockChange(this.isLocked);
    });

    // Standard FPS Pointer Lock mouse look with Safari/Chrome spike filtering + adjustable sensitivity
    document.addEventListener('mousemove', (e) => {
      if (!this.isLocked) return;
      const mx = e.movementX || 0;
      const my = e.movementY || 0;
      if (Math.abs(mx) > 250 || Math.abs(my) > 250) return;

      const sensitivity = 0.0021 * this.sensitivityScale;
      this.yaw -= mx * sensitivity;
      this.pitch -= my * sensitivity;
      this.pitch = Math.max(-Math.PI * 0.44, Math.min(Math.PI * 0.44, this.pitch));
    });

    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'KeyR' && this.placementMode) {
        this.placementMode.rotY += Math.PI / 2;
      }
      if (e.code === 'KeyG' && this.placementMode) {
        this.placementMode.gridSnap = !this.placementMode.gridSnap;
        if (this.onPlacementChange) this.onPlacementChange(this.placementMode);
      }
      if (e.code === 'Escape') {
        if (this.placementMode) {
          const canceled = this.placementMode;
          this.placementMode = null;
          if (this.onPlacementCancel) this.onPlacementCancel(canceled);
          if (this.onPlacementChange) this.onPlacementChange(null);
        }
        // Explicitly release Pointer Lock so ESC reliably returns the mouse cursor
        this.exitLock();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  requestLock() {
    if (!this.domElement.requestPointerLock) return;
    try {
      const promise = this.domElement.requestPointerLock({ unadjustedMovement: true });
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          try {
            this.domElement.requestPointerLock();
          } catch (_) {}
        });
      }
    } catch (_) {
      this.domElement.requestPointerLock();
    }
  }

  exitLock() {
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
  }

  setHeldItem(item, playSound = true) {
    const hadItem = Boolean(this.heldItem);
    this.heldItem = item;
    while (this.handRoot.children.length > 0) {
      this.handRoot.remove(this.handRoot.children[0]);
    }
    this.isChargingThrow = false;
    this.chargeTime = 0;
    this.trajectoryLine.visible = false;

    if (!item) {
      // Restore 3D empty right hand for slapping
      this.handRoot.add(this.emptyHandMesh);
      this.pickupAnim = 0.25;
      if (hadItem && playSound) sound.putdown();
      return;
    }

    // Trigger smooth rise-from-side pickup animation + sound
    this.pickupAnim = 0;
    if (playSound) sound.pickup();

    let mesh = null;
    if (item.kind === 'scanner') {
      mesh = createScannerMesh();
      mesh.position.set(0.32, -0.24, -0.48);
      mesh.rotation.set(0.1, 0.25, 0);
      mesh.scale.setScalar(1.35);
    } else if (item.kind === 'product') {
      const p = PRODUCTS.find((x) => x.id === item.productId);
      mesh = createProductMesh(p);
      mesh.position.set(0.34, -0.32, -0.55);
      mesh.scale.setScalar(1.15);
    } else if (item.kind === 'weapon') {
      mesh = createWeaponMesh(item.weaponId);
      mesh.position.set(0.32, -0.25, -0.58);
      mesh.scale.setScalar(1.0);
    }

    if (mesh) this.handRoot.add(mesh);
  }

  triggerSlap() {
    if (this.heldItem || this.slapCooldown > 0) return false;
    this.slapAnim = 0;
    this.slapCooldown = 0.42;
    sound.slapWhoosh();
    return true;
  }

  triggerThrowFollowThrough() {
    this.throwFollowAnim = 0;
  }

  getChargeRatio() {
    return Math.min(1, this.chargeTime / this.maxChargeTime);
  }

  getHeldLabel() {
    if (!this.heldItem) return { name: '空手', hint: '左鍵拿起物品／對人空手搧巴掌' };
    if (this.heldItem.kind === 'scanner') return { name: '3D 條碼掃碼機', hint: '左鍵掃描櫃檯商品｜按 F 放回座充' };
    if (this.heldItem.kind === 'product') {
      const p = PRODUCTS.find((x) => x.id === this.heldItem.productId);
      return { name: p ? p.name : '商品', hint: '按住左鍵蓄力舉起丟出｜按 F 放下' };
    }
    if (this.heldItem.kind === 'weapon') {
      const w = WEAPONS.find((x) => x.id === this.heldItem.weaponId);
      return { name: w ? w.name : '武器', hint: '左鍵開火｜按 F 放回櫃檯下武器架' };
    }
    return { name: '空手', hint: '' };
  }

  getThrowOriginAndVelocity(chargeRatio = this.getChargeRatio()) {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const origin = this.camera.position.clone().addScaledVector(dir, 0.55).add(new THREE.Vector3(0, -0.05, 0));
    const speed = 10.5 + chargeRatio * 15.0;
    const vel = dir.multiplyScalar(speed);
    vel.y += 2.0 + chargeRatio * 2.4;
    return { origin, vel };
  }

  applyKnockback(vec) {
    this.knockback.add(vec);
  }

  resetForLevel() {
    this.position.set(-4.8, 1.65, -4.4);
    this.yaw = Math.PI - 0.18;
    this.pitch = -0.08;
    this.knockback.set(0, 0, 0);
    this.hp = this.maxHp;
    this._syncCamera();
  }

  update(dt, storeBuilder) {
    this.slapCooldown = Math.max(0, this.slapCooldown - dt);
    this.cameraPunch = Math.max(0, this.cameraPunch - dt * 6);

    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wishDir = new THREE.Vector3();

    if (this.isLocked) {
      if (this.keys['KeyW']) wishDir.add(forward);
      if (this.keys['KeyS']) wishDir.sub(forward);
      if (this.keys['KeyD']) wishDir.add(right);
      if (this.keys['KeyA']) wishDir.sub(right);
    }

    const isSprinting = this.keys['ShiftLeft'] || this.keys['ShiftRight'];
    const maxSpeed = isSprinting ? 7.4 : 4.9;
    const targetVel = wishDir.lengthSq() > 0.001 ? wishDir.normalize().multiplyScalar(maxSpeed) : new THREE.Vector3();
    const damp = 1 - Math.exp(-15 * dt);
    this.velocity.lerp(targetVel, damp);

    const moving = this.velocity.lengthSq() > 0.15;
    if (moving) {
      this.bobTime += dt * (isSprinting ? 13 : 9.5);
    }

    const move = this.velocity.clone().multiplyScalar(dt);
    if (this.knockback.lengthSq() > 0.001) {
      move.addScaledVector(this.knockback, dt);
      this.knockback.multiplyScalar(Math.max(0, 1 - dt * 5.5));
    }

    const desired = this.position.clone().add(move);
    const resolved = this.collision.resolveCircleMove(this.position, desired, 0.42);
    this.position.x = resolved.x;
    this.position.z = resolved.z;

    this.position.y = 1.65 + (moving ? Math.sin(this.bobTime) * 0.035 : 0);

    // Update left-click throw charge
    if (this.isChargingThrow && this.heldItem && this.heldItem.kind === 'product') {
      this.chargeTime = Math.min(this.maxChargeTime, this.chargeTime + dt);
    } else {
      this.chargeTime = 0;
    }

    // Advance smooth animations
    if (this.pickupAnim < 1) this.pickupAnim = Math.min(1, this.pickupAnim + dt * 3.8);
    if (this.slapAnim < 1) this.slapAnim = Math.min(1, this.slapAnim + dt * 3.2);
    if (this.throwFollowAnim < 1) this.throwFollowAnim = Math.min(1, this.throwFollowAnim + dt * 4.2);

    const chargeRatio = this.getChargeRatio();
    const easePickup = 1 - Math.pow(1 - this.pickupAnim, 3);
    const pickupDropY = (1 - easePickup) * -0.34;
    const pickupSideX = (1 - easePickup) * 0.16;
    const pickupTiltX = (1 - easePickup) * -0.55;

    // Progressive charge raise + escalating tremble shake!
    const chargeRaiseY = chargeRatio * 0.25;
    const chargeBackZ = chargeRatio * 0.22;
    const chargeOutX = chargeRatio * 0.07;
    const chargeTiltX = chargeRatio * 0.58;

    const shakeAmp = chargeRatio > 0.15 ? Math.pow(chargeRatio, 2) * 0.022 : 0;
    const shakeX = (Math.random() - 0.5) * 2 * shakeAmp;
    const shakeY = (Math.random() - 0.5) * 2 * shakeAmp;
    const shakeZ = (Math.random() - 0.5) * 2 * shakeAmp;

    // Empty-hand Slap Sweep Animation (wind-up -> explosive horizontal slap -> recovery)
    let slapX = 0;
    let slapY = 0;
    let slapZ = 0;
    let slapRotY = 0;
    let slapRotZ = 0;
    if (!this.heldItem && this.slapAnim < 1) {
      const t = this.slapAnim;
      if (t < 0.2) {
        // Wind up to the right
        const k = t / 0.2;
        slapX = k * 0.24;
        slapY = k * 0.08;
        slapRotY = -k * 0.65;
        slapRotZ = -k * 0.45;
      } else if (t < 0.52) {
        // Explosive horizontal sweep across screen from right to left!
        const k = (t - 0.2) / 0.32;
        const ease = 1 - Math.pow(1 - k, 2);
        slapX = 0.24 - ease * 0.92;
        slapY = 0.08 + Math.sin(k * Math.PI) * 0.1;
        slapZ = -Math.sin(k * Math.PI) * 0.26;
        slapRotY = -0.65 + ease * 1.95;
        slapRotZ = -0.45 + ease * 1.1;
      } else {
        // Smooth recovery back to idle
        const k = (t - 0.52) / 0.48;
        slapX = -0.68 * (1 - k);
        slapY = 0.08 * (1 - k);
        slapRotY = 1.3 * (1 - k);
        slapRotZ = 0.65 * (1 - k);
      }
    }

    // Throw follow-through forward push
    let followZ = 0;
    let followRotX = 0;
    if (!this.heldItem && this.throwFollowAnim < 1) {
      const k = Math.sin(this.throwFollowAnim * Math.PI);
      followZ = -k * 0.28;
      followRotX = -k * 0.65;
    }

    this.handRecoil = Math.max(0, this.handRecoil - dt * 5);
    this.handRoot.position.set(
      (moving ? Math.cos(this.bobTime * 0.5) * 0.014 : 0) + pickupSideX + chargeOutX + shakeX + slapX,
      (moving ? Math.abs(Math.sin(this.bobTime)) * -0.015 : 0) + pickupDropY + chargeRaiseY + shakeY + slapY,
      this.handRecoil * 0.12 + chargeBackZ + shakeZ + slapZ + followZ
    );
    this.handRoot.rotation.set(
      pickupTiltX + chargeTiltX + (shakeY * 4) + followRotX,
      slapRotY,
      slapRotZ + (shakeX * 4)
    );

    this._syncCamera(shakeAmp);

    // Update throw trajectory preview while charging
    if (this.isChargingThrow && this.heldItem && this.heldItem.kind === 'product') {
      const { origin, vel } = this.getThrowOriginAndVelocity(chargeRatio);
      const posAttr = this.trajectoryLine.geometry.attributes.position;
      const g = -16.0;
      for (let i = 0; i < 26; i++) {
        const t = i * 0.055;
        const px = origin.x + vel.x * t;
        const py = Math.max(0.05, origin.y + vel.y * t + 0.5 * g * t * t);
        const pz = origin.z + vel.z * t;
        posAttr.setXYZ(i, px, py, pz);
      }
      posAttr.needsUpdate = true;
      this.trajectoryLine.visible = true;
    } else {
      this.trajectoryLine.visible = false;
    }

    if (this.placementMode && storeBuilder) {
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      let targetX = Math.max(-7.6, Math.min(6.8, this.position.x + dir.x * 3.1));
      let targetZ = Math.max(-6.8, Math.min(2.2, this.position.z + dir.z * 3.1));
      if (this.placementMode.gridSnap !== false) {
        targetX = Math.round(targetX * 2) / 2;
        targetZ = Math.round(targetZ * 2) / 2;
      }
      this.placementMode.targetX = targetX;
      this.placementMode.targetZ = targetZ;
      this.placementMode.valid = storeBuilder.previewPlacement(
        this.placementMode.id,
        targetX,
        targetZ,
        this.placementMode.rotY
      );
    }
  }

  _syncCamera(chargeShake = 0) {
    this.camera.position.copy(this.position);
    this.camera.rotation.order = 'YXZ';
    const punchRoll = this.cameraPunch * 0.04;
    this.camera.rotation.y = this.yaw + (chargeShake > 0 ? (Math.random() - 0.5) * chargeShake * 0.6 : 0);
    this.camera.rotation.x = this.pitch + this.cameraPunch * 0.03 + (chargeShake > 0 ? (Math.random() - 0.5) * chargeShake * 0.6 : 0);
    this.camera.rotation.z = punchRoll;
  }
}
