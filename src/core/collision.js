import * as THREE from 'three';

export class CollisionSystem {
  constructor() {
    this.boxes = []; // { id, minX, maxX, minZ, maxZ, minY, maxY, tag, active, mesh }
    this.worldBounds = { minX: -28, maxX: 28, minZ: -12, maxZ: 22 };
  }

  addBox(id, minX, maxX, minZ, maxZ, minY = 0, maxY = 3, tag = 'static', mesh = null) {
    const entry = { id, minX, maxX, minZ, maxZ, minY, maxY, tag, active: true, mesh };
    this.boxes.push(entry);
    return entry;
  }

  addFromObject(id, object3D, tag = 'static', pad = 0.0) {
    object3D.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(object3D);
    return this.addBox(
      id,
      box.min.x - pad,
      box.max.x + pad,
      box.min.z - pad,
      box.max.z + pad,
      box.min.y,
      box.max.y,
      tag,
      object3D
    );
  }

  updateBox(id, minX, maxX, minZ, maxZ) {
    const b = this.boxes.find((x) => x.id === id);
    if (!b) return;
    b.minX = minX;
    b.maxX = maxX;
    b.minZ = minZ;
    b.maxZ = maxZ;
  }

  setActive(id, active) {
    const b = this.boxes.find((x) => x.id === id);
    if (b) b.active = active;
  }

  removeById(id) {
    this.boxes = this.boxes.filter((x) => x.id !== id);
  }

  resolveCircleMove(currentPos, desiredPos, radius = 0.42, ignoreTags = []) {
    const totalDx = desiredPos.x - currentPos.x;
    const totalDz = desiredPos.z - currentPos.z;
    const totalDist = Math.hypot(totalDx, totalDz);
    const steps = Math.max(1, Math.ceil(totalDist / 0.2));

    const result = currentPos.clone();
    const stepDx = totalDx / steps;
    const stepDz = totalDz / steps;

    for (let s = 0; s < steps; s++) {
      result.x += stepDx;
      result.z += stepDz;

      // Clamp to world boundaries
      result.x = Math.max(this.worldBounds.minX + radius, Math.min(this.worldBounds.maxX - radius, result.x));
      result.z = Math.max(this.worldBounds.minZ + radius, Math.min(this.worldBounds.maxZ - radius, result.z));

      // Iterative circle-vs-AABB push-out for zero clipping & smooth wall sliding
      for (let iter = 0; iter < 3; iter++) {
        for (const b of this.boxes) {
          if (!b.active) continue;
          if (ignoreTags.includes(b.tag)) continue;

          const closestX = Math.max(b.minX, Math.min(result.x, b.maxX));
          const closestZ = Math.max(b.minZ, Math.min(result.z, b.maxZ));
          const dx = result.x - closestX;
          const dz = result.z - closestZ;
          const distSq = dx * dx + dz * dz;

          if (distSq < radius * radius) {
            if (distSq > 1e-6) {
              const dist = Math.sqrt(distSq);
              const push = radius - dist;
              result.x += (dx / dist) * push;
              result.z += (dz / dist) * push;
            } else {
              const penLeft = Math.abs(result.x - b.minX);
              const penRight = Math.abs(b.maxX - result.x);
              const penTop = Math.abs(result.z - b.minZ);
              const penBottom = Math.abs(b.maxZ - result.z);
              const minPen = Math.min(penLeft, penRight, penTop, penBottom);
              if (minPen === penLeft) result.x = b.minX - radius;
              else if (minPen === penRight) result.x = b.maxX + radius;
              else if (minPen === penTop) result.z = b.minZ - radius;
              else result.z = b.maxZ + radius;
            }
          }
        }
      }
    }

    return result;
  }
}
