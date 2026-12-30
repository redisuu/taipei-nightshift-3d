import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

mkdirSync('docs/screenshots', { recursive: true });

const targetPort = process.env.VERIFY_PORT || '5173';
const targetHost = '127.0.0.1';
const targetUrl = ['http', '://', targetHost, ':', targetPort, '/'].join('');

const errors = [];
const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`CONSOLE ERROR: ${msg.text()}`);
});
page.on('pageerror', (err) => {
  errors.push(`PAGE ERROR: ${err.message}`);
});

await page.goto(targetUrl, { waitUntil: 'networkidle' });
await page.waitForFunction(() => Boolean(window.__GAME_DEBUG__), { timeout: 20000 });
await page.waitForTimeout(800);

// Dismiss pause overlay visually for clear screenshots
await page.evaluate(() => {
  document.getElementById('pause-overlay')?.classList.add('hidden');
  document.getElementById('crosshair')?.classList.remove('hidden');
});
await page.waitForTimeout(400);

// 1. Store interior behind counter
await page.evaluate(() => {
  const { player } = window.__GAME_DEBUG__;
  player.position.set(-4.6, 1.65, -4.4);
  player.yaw = -2.75;
  player.pitch = -0.1;
  player._syncCamera();
});
await page.waitForTimeout(300);
await page.screenshot({ path: 'docs/screenshots/v1_store_interior.png' });

// Verify zero-clipping collision against counter front
const clipTest = await page.evaluate(() => {
  const { player } = window.__GAME_DEBUG__;
  const startZ = -4.2;
  player.position.set(-5.0, 1.65, startZ);
  const resolved = player.collision.resolveCircleMove(
    player.position,
    player.position.clone().add({ x: 0, y: 0, z: 2.2 }),
    0.42
  );
  return { attemptedZ: startZ + 2.2, resolvedZ: resolved.z, blocked: resolved.z <= -3.4 };
});

// 2. Taipei street, green sidewalk, crosswalk & traffic
await page.evaluate(() => {
  const { player, traffic } = window.__GAME_DEBUG__;
  player.position.set(-3.5, 1.65, 6.2);
  player.yaw = -2.45;
  player.pitch = -0.14;
  player._syncCamera();
  if (!traffic.illegalCar) traffic._spawnIllegalCar();
});
await page.waitForTimeout(1200);
await page.screenshot({ path: 'docs/screenshots/v1_taipei_street.png' });

// 3. Top-right persistent shop panel + unlock level 5 & weapons/facilities
await page.evaluate(() => {
  const dbg = window.__GAME_DEBUG__;
  dbg.forceLevel(5);
  dbg.addCash(9000);
  dbg.ui.setShopOpen(true);
});
await page.waitForTimeout(350);
await page.screenshot({ path: 'docs/screenshots/v1_shop_panel.png' });

// 4. Parody magazine flip reader
await page.evaluate(() => {
  const dbg = window.__GAME_DEBUG__;
  dbg.ui.setShopOpen(false);
  dbg.ui.openMagazineModal();
});
await page.waitForTimeout(300);
await page.screenshot({ path: 'docs/screenshots/v1_parody_magazine.png' });

// 5. Boss battle + Rocket Launcher held
await page.evaluate(() => {
  const dbg = window.__GAME_DEBUG__;
  document.getElementById('magazine-modal')?.classList.add('hidden');
  document.getElementById('pause-overlay')?.classList.add('hidden');
  dbg.store.unlockWeapon('rocket');
  dbg.player.setHeldItem({ kind: 'weapon', weaponId: 'rocket' });
  dbg.ui.updateHandHud(dbg.player);
  dbg.customers.spawnBoss('manager');
  dbg.player.position.set(-2.5, 1.65, -2.2);
  dbg.player.yaw = -2.8;
  dbg.player.pitch = -0.06;
  dbg.player._syncCamera();
});
await page.waitForTimeout(450);
await page.screenshot({ path: 'docs/screenshots/v1_boss_weapons.png' });

console.log('COLLISION_TEST:', JSON.stringify(clipTest));
console.log('ERROR_COUNT:', errors.length);
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}

await browser.close();
