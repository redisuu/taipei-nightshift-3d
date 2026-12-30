import * as THREE from 'three';
import { createCarMesh } from '../world/propFactory.js';
import { MEME_LINES } from '../core/config.js';
import { sound } from '../core/audio.js';

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export class TrafficSystem {
  constructor(scene, collision, streetBuilder, ui) {
    this.scene = scene;
    this.collision = collision;
    this.street = streetBuilder;
    this.ui = ui;

    this.cars = [];
    this.illegalCar = null;
    this.illegalTimer = 14;
    this.hazardClock = 0;

    // Spawn 6 unmistakable real-brand Taipei cars across both lanes (zero overlap)
    const brandRoster = ['toyota', 'bmw', 'honda', 'toyota_taxi', 'benz', 'toyota'];
    const lanes = [
      { dir: 1, z: 10.6, startXs: [-24, -8, 9] },
      { dir: -1, z: 15.2, startXs: [24, 7, -10] },
    ];
    let idCounter = 0;
    for (const lane of lanes) {
      for (const sx of lane.startXs) {
        const brand = brandRoster[idCounter % brandRoster.length];
        const is89 = brand === 'bmw' || brand === 'benz';
        const mesh = createCarMesh(brand);
        mesh.position.set(sx, 0, lane.z);
        mesh.rotation.y = lane.dir === 1 ? 0 : Math.PI;
        this.scene.add(mesh);

        this.cars.push({
          id: `car_${idCounter++}`,
          mesh,
          brand,
          brandLabel: mesh.userData.brandLabel || brand,
          type: is89 ? 'bmw' : 'jp',
          dir: lane.dir,
          baseZ: lane.z,
          currentZ: lane.z,
          speed: is89 ? 10.8 : 6.4,
          maxSpeed: is89 ? 11.2 : 6.8,
          overtaking: false,
          overtakeTimer: 0,
          hornCooldown: 0,
        });
      }
    }
  }

  update(dt, player, levelConfig) {
    this.hazardClock += dt;
    const playerPos = player.position;
    const playerOnCrosswalk = this.street.isOnCrosswalk(playerPos);
    const playerOnRoad = this.street.isOnRoad(playerPos);

    for (const car of this.cars) {
      car.hornCooldown = Math.max(0, car.hornCooldown - dt);
      let desiredSpeed = car.maxSpeed;
      let blockedByCar = false;
      let blockedByPlayer = false;

      // 1. Strict Zero-Clipping Car-to-Car Spacing Check
      for (const other of this.cars) {
        if (other === car) continue;
        if (Math.abs(other.currentZ - car.currentZ) > 1.85) continue;
        const aheadDist = (other.mesh.position.x - car.mesh.position.x) * car.dir;
        if (aheadDist > 0 && aheadDist < 7.6) {
          blockedByCar = true;
          if (aheadDist < 5.2) {
            desiredSpeed = 0;
          } else {
            desiredSpeed = Math.min(desiredSpeed, Math.max(0, other.speed * 0.8));
          }
        }
      }

      // 2. Pedestrian Emperor Rule on Crosswalk (ALL cars including 89 BMW must stop!)
      if (playerOnCrosswalk) {
        const distToCrosswalk = (0 - car.mesh.position.x) * car.dir;
        if (distToCrosswalk > 2.2 && distToCrosswalk < 7.8) {
          desiredSpeed = 0;
          blockedByPlayer = true;
          if (car.hornCooldown <= 0) {
            sound.carHorn(car.type === 'bmw');
            this.ui.spawnSpeechBubble(car.mesh.position.clone().add(new THREE.Vector3(0, 2.2, 0)), pick(MEME_LINES.crosswalkHorn), 2.4);
            car.hornCooldown = 3.8;
          }
        }
      } else if (playerOnRoad) {
        // 3. Non-crosswalk behavior: JP car yields & complains vs 89 BMW rams or overtakes!
        const dx = (playerPos.x - car.mesh.position.x) * car.dir;
        const dz = Math.abs(playerPos.z - car.currentZ);
        if (dx > 0.5 && dx < 6.5 && dz < 1.65) {
          if (car.type === 'jp') {
            desiredSpeed = 0;
            blockedByPlayer = true;
            if (car.hornCooldown <= 0) {
              sound.carHorn(false);
              this.ui.spawnSpeechBubble(car.mesh.position.clone().add(new THREE.Vector3(0, 2.2, 0)), pick(MEME_LINES.jpCarYield), 2.6);
              car.hornCooldown = 3.5;
            }
          } else {
            // 89 BMW: Hit player flying!
            if (dx < 2.6 && dz < 1.3) {
              sound.carHorn(true);
              sound.hitImpact(true);
              player.applyKnockback(new THREE.Vector3(car.dir * 16, 0, -9));
              player.hp = Math.max(10, player.hp - 18);
              this.ui.showToast('💥 被 89 雙 B 撞飛！沒走斑馬線雙 B 不會讓你！', 'danger');
              this.ui.spawnSpeechBubble(car.mesh.position.clone().add(new THREE.Vector3(0, 2.2, 0)), pick(MEME_LINES.bmw89Hit), 2.4, true);
              car.hornCooldown = 2.5;
            }
          }
        }
      }

      // 4. 89 BMW Double-Yellow Line Reverse Overtaking!
      if (car.type === 'bmw' && blockedByCar && !playerOnCrosswalk && !car.overtaking) {
        const oncomingZ = car.dir === 1 ? 15.2 : 10.6;
        // Check if oncoming lane is reasonably clear nearby to avoid head-on clipping
        const oncomingBlocked = this.cars.some(
          (o) => o !== car && Math.abs(o.currentZ - oncomingZ) < 1.8 && Math.abs(o.mesh.position.x - car.mesh.position.x) < 11
        );
        if (!oncomingBlocked) {
          car.overtaking = true;
          car.overtakeTimer = 2.6;
          sound.carHorn(true);
          this.ui.spawnSpeechBubble(car.mesh.position.clone().add(new THREE.Vector3(0, 2.2, 0)), pick(MEME_LINES.bmw89Pass), 2.6, true);
        }
      }

      if (car.overtaking) {
        car.overtakeTimer -= dt;
        const targetZ = car.dir === 1 ? 15.2 : 10.6;
        car.currentZ += (targetZ - car.currentZ) * Math.min(1, dt * 5.5);
        desiredSpeed = car.maxSpeed * 1.18;
        if (car.overtakeTimer <= 0) {
          car.overtaking = false;
        }
      } else {
        car.currentZ += (car.baseZ - car.currentZ) * Math.min(1, dt * 4.0);
      }

      // Smooth acceleration / braking
      const accel = desiredSpeed < car.speed ? 14 : 5.5;
      car.speed += (desiredSpeed - car.speed) * Math.min(1, dt * accel);
      if (blockedByPlayer && desiredSpeed === 0) car.speed = Math.min(car.speed, 0.2);

      car.mesh.position.x += car.dir * car.speed * dt;
      car.mesh.position.z = car.currentZ;

      // Spin wheels
      if (car.mesh.userData.wheels) {
        for (const w of car.mesh.userData.wheels) {
          w.rotation.z -= car.speed * dt * 2.5;
        }
      }

      // Loop around map edges
      if (car.dir === 1 && car.mesh.position.x > 31) {
        car.mesh.position.x = -31;
        car.overtaking = false;
      } else if (car.dir === -1 && car.mesh.position.x < -31) {
        car.mesh.position.x = 31;
        car.overtaking = false;
      }
    }

    // 5. Illegal Parking on Taipei Green Sidewalk (閃雙黃燈違停)
    this._updateIllegalParking(dt, levelConfig);
  }

  _updateIllegalParking(dt, levelConfig) {
    if (!this.illegalCar) {
      this.illegalTimer -= dt;
      if (this.illegalTimer <= 0) {
        this._spawnIllegalCar();
        this.illegalTimer = levelConfig.illegalParkInterval || 24;
      }
      return;
    }

    const ic = this.illegalCar;
    // Blink hazard lights
    const blinkOn = Math.floor(this.hazardClock * 3.5) % 2 === 0;
    if (ic.mesh.userData.hazardMat) {
      ic.mesh.userData.hazardMat.emissiveIntensity = blinkOn ? 3.5 : 0.05;
    }

    if (ic.state === 'arriving') {
      ic.mesh.position.x += 5.5 * dt;
      if (ic.mesh.position.x >= ic.parkX) {
        ic.mesh.position.x = ic.parkX;
        ic.state = 'parked';
        this.collision.addBox('illegal_car', ic.parkX - 2.15, ic.parkX + 2.15, 6.2, 8.2, 0, 1.8, 'illegal_car', ic.mesh);
        this.ui.showToast('🚨 有車直接開上綠色人行道閃雙黃燈違停！快拿飲料或食物砸他驅趕！', 'warn');
        this.ui.spawnSpeechBubble(ic.mesh.position.clone().add(new THREE.Vector3(0, 2.2, 0)), '臨停買個茶葉蛋一下下啦！', 3.0);
      }
    } else if (ic.state === 'parked') {
      if (ic.shakeTimer > 0) {
        ic.shakeTimer -= dt;
        ic.mesh.position.y = Math.sin(ic.shakeTimer * 45) * 0.06;
      } else {
        ic.mesh.position.y = 0;
      }
    } else if (ic.state === 'fleeing') {
      ic.mesh.position.x += 13 * dt;
      if (ic.mesh.position.x > 32) {
        this.scene.remove(ic.mesh);
        this.illegalCar = null;
      }
    }
  }

  _spawnIllegalCar() {
    const illegalBrands = ['benz', 'bmw', 'toyota', 'honda'];
    const brand = illegalBrands[Math.floor(Math.random() * illegalBrands.length)];
    const mesh = createCarMesh(brand);
    const parkX = Math.random() > 0.5 ? 5.8 : -6.2;
    mesh.position.set(-28, 0, 7.2);
    this.scene.add(mesh);
    this.illegalCar = {
      mesh,
      parkX,
      state: 'arriving',
      hits: 0,
      maxHits: 4,
      shakeTimer: 0,
    };
  }

  hitIllegalCar(hitPos) {
    if (!this.illegalCar || this.illegalCar.state !== 'parked') return false;
    const ic = this.illegalCar;
    const dist = hitPos.distanceTo(ic.mesh.position);
    if (dist > 2.8) return false;

    ic.hits++;
    ic.shakeTimer = 0.45;
    sound.alarm();
    sound.hitImpact(true);
    const line = MEME_LINES.illegalParkTaunt[Math.min(ic.hits - 1, MEME_LINES.illegalParkTaunt.length - 1)];
    this.ui.spawnSpeechBubble(ic.mesh.position.clone().add(new THREE.Vector3(0, 2.3, 0)), line, 2.6, true);

    if (ic.hits >= ic.maxHits) {
      ic.state = 'fleeing';
      this.collision.removeById('illegal_car');
      this.ui.showToast('🎉 成功砸跑違停車！正義伸張獎勵 +$120！');
      return 'scared_away';
    }
    return 'hit';
  }
}
