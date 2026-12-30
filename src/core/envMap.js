import * as THREE from 'three';

/**
 * High-Contrast HDR Virtual Taipei Convenience Store & Night Street PMREM Environment Map.
 * Creates razor-sharp fluorescent tube specular highlights, crisp stainless steel reflections,
 * clearcoat glass & car paint reflections, and Taipei night neon strips on wet asphalt.
 */
export function createStoreEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#070b14');

  // High-contrast overhead LED troffer light bars (unmistakable reflections on cans, glass, chrome & car roofs)
  const brightTubeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(10.5, 11.2, 12.0) });
  const softTubeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.0, 5.4, 6.0) });
  for (let x = -7; x <= 7; x += 3.5) {
    for (let z = -5; z <= 5; z += 3.3) {
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 0.38),
        Math.abs(x) < 4 ? brightTubeMat : softTubeMat
      );
      strip.rotation.x = Math.PI / 2;
      strip.position.set(x, 4.6, z);
      envScene.add(strip);
    }
  }

  // Warm convenience-store counter cove & Hi-Café menu board reflection wall
  const warmCounterWall = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 2.4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.8, 2.7, 1.7) })
  );
  warmCounterWall.position.set(-7.5, 2.0, 0);
  warmCounterWall.rotation.y = Math.PI / 2;
  envScene.add(warmCounterWall);

  // Cool white-blue glass beverage cooler reflection wall
  const coolFridgeWall = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 2.8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 4.0, 5.4) })
  );
  coolFridgeWall.position.set(7.5, 1.8, 0);
  coolFridgeWall.rotation.y = -Math.PI / 2;
  envScene.add(coolFridgeWall);

  // Storefront emerald/orange signage rim highlight
  const frontSignStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 1.1),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 3.8, 1.7) })
  );
  frontSignStrip.position.set(0, 3.5, 7.6);
  frontSignStrip.rotation.y = Math.PI;
  envScene.add(frontSignStrip);

  // Taipei Night Street multi-color neon specular reflection strips (reflects on car bodywork, windows & wet road!)
  const neonStrips = [
    { x: -5.2, y: 2.2, w: 2.2, h: 1.8, col: new THREE.Color(5.2, 1.1, 1.4) }, // Warm red/orange shop sign
    { x: -1.8, y: 2.5, w: 1.8, h: 2.2, col: new THREE.Color(1.4, 2.8, 5.8) }, // Electric cyan/blue pharmacy sign
    { x: 1.8, y: 2.4, w: 2.0, h: 2.4, col: new THREE.Color(4.8, 1.5, 5.6) },  // Purple/magenta netcafe neon
    { x: 5.2, y: 2.1, w: 2.4, h: 1.7, col: new THREE.Color(5.5, 3.6, 0.9) }, // Warm amber streetlamp & food sign
  ];
  for (const ns of neonStrips) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ns.w, ns.h), new THREE.MeshBasicMaterial({ color: ns.col }));
    m.position.set(ns.x, ns.y, 7.55);
    m.rotation.y = Math.PI;
    envScene.add(m);
  }

  // Back wall soft studio fill
  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 3.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.5, 2.0) })
  );
  backWall.position.set(0, 2.0, -7.5);
  envScene.add(backWall);

  // Glossy white porcelain floor upward bounce
  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.82, 0.86, 0.92) })
  );
  floorBounce.rotation.x = -Math.PI / 2;
  floorBounce.position.y = -1.2;
  envScene.add(floorBounce);

  const envRT = pmrem.fromScene(envScene, 0.02);
  pmrem.dispose();
  return envRT.texture;
}
