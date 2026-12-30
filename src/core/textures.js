import * as THREE from 'three';

let _brushedMetalRoughness = null;
export function getBrushedMetalRoughnessMap() {
  if (_brushedMetalRoughness) return _brushedMetalRoughness;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#363636';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 34 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  _brushedMetalRoughness = tex;
  return tex;
}

let _glassReflectionTex = null;
export function getGlassReflectionTexture() {
  if (_glassReflectionTex) return _glassReflectionTex;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  // Subtle cool architectural glass base + diagonal ceiling-light reflection bands + faint chilled edge sheen
  ctx.fillStyle = 'rgba(215, 236, 255, 0.16)';
  ctx.fillRect(0, 0, 512, 512);

  // Diagonal reflection streaks (overhead fluorescent reflection bands)
  const g1 = ctx.createLinearGradient(0, 0, 512, 512);
  g1.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  g1.addColorStop(0.18, 'rgba(255,255,255,0.04)');
  g1.addColorStop(0.28, 'rgba(255,255,255,0.44)');
  g1.addColorStop(0.35, 'rgba(240,249,255,0.16)');
  g1.addColorStop(0.46, 'rgba(255,255,255,0.0)');
  g1.addColorStop(0.66, 'rgba(255,255,255,0.0)');
  g1.addColorStop(0.74, 'rgba(255,255,255,0.28)');
  g1.addColorStop(0.81, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tempered-glass perimeter bevel reflection
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.6)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 502);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  _glassReflectionTex = tex;
  return tex;
}

function makeCanvasTexture(width, height, drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

/**
 * 1024x1024 Photorealistic Taiwanese Convenience Store Polished 60x60cm Porcelain Tiles (with stone veining & recessed grout)
 */
export function createStoreFloorTexture() {
  return makeCanvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#9ea8b8';
    ctx.fillRect(0, 0, w, h);
    const step = 256;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const alt = ((x + y) / step) % 2 === 0;
        const grad = ctx.createLinearGradient(x, y, x + step, y + step);
        grad.addColorStop(0, alt ? '#f5f6f8' : '#eef1f5');
        grad.addColorStop(0.55, alt ? '#ebeef3' : '#e5e9ef');
        grad.addColorStop(1, alt ? '#e0e5ed' : '#dbe1ea');
        ctx.fillStyle = grad;
        ctx.fillRect(x + 3, y + 3, step - 6, step - 6);

        // Multi-layer subtle porcelain marble veining
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x + 14, y + (alt ? 52 : 168));
        ctx.bezierCurveTo(x + 96, y + 88, x + 164, y + 156, x + step - 18, y + (alt ? 192 : 64));
        ctx.stroke();

        ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 40, y + (alt ? 210 : 40));
        ctx.bezierCurveTo(x + 110, y + 140, x + 170, y + 100, x + step - 24, y + (alt ? 80 : 210));
        ctx.stroke();

        for (let k = 0; k < 90; k++) {
          ctx.fillStyle = k % 3 === 0 ? 'rgba(255,255,255,0.52)' : 'rgba(100,116,139,0.11)';
          ctx.fillRect(x + 6 + Math.random() * (step - 12), y + 6 + Math.random() * (step - 12), 2.5, 2.5);
        }
        // Crisp beveled tile edge highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x + 4, y + step - 4);
        ctx.lineTo(x + 4, y + 4);
        ctx.lineTo(x + step - 4, y + 4);
        ctx.stroke();
      }
    }
  }, 8, 5);
}

/**
 * 1024x1024 Matching Floor Roughness Map: mirror-gloss porcelain tile centers vs. matte grout seams & subtle foot-traffic micro-scuffs
 */
export function createStoreFloorRoughnessMap() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#dcdcdc';
  ctx.fillRect(0, 0, 1024, 1024);
  const step = 256;
  for (let y = 0; y < 1024; y += step) {
    for (let x = 0; x < 1024; x += step) {
      ctx.fillStyle = '#141414';
      ctx.fillRect(x + 4, y + 4, step - 8, step - 8);
      for (let k = 0; k < 48; k++) {
        ctx.fillStyle = 'rgba(58,58,58,0.28)';
        ctx.fillRect(x + 10 + Math.random() * (step - 20), y + 10 + Math.random() * (step - 20), 14, 5);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 5);
  return tex;
}

/**
 * 1024x1024 Floor Bump Map: physical recessed grout grooves & beveled tile shoulders
 */
export function createStoreFloorBumpMap() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#181818';
  ctx.fillRect(0, 0, 1024, 1024);
  const step = 256;
  for (let y = 0; y < 1024; y += step) {
    for (let x = 0; x < 1024; x += step) {
      ctx.fillStyle = '#a8a8a8';
      ctx.fillRect(x + 3, y + 3, step - 6, step - 6);
      ctx.fillStyle = '#f2f2f2';
      ctx.fillRect(x + 6, y + 6, step - 12, step - 12);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 5);
  return tex;
}

/**
 * Navy Blue Ribbed Upper Wall Fascia + Warm-Yellow "Hello! ☺" Sign
 */
export function createHelloWallTexture(withHelloText = true) {
  return makeCanvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0c234d';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 14) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x, 0, 5, h);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x + 5, 0, 4, h);
    }
    if (withHelloText) {
      ctx.shadowColor = 'rgba(253, 224, 71, 0.55)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#fde68a';
      ctx.font = 'italic 700 92px "Comic Sans MS", "Marker Felt", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Hello! ☺', w * 0.56, h * 0.54);
      ctx.shadowBlur = 0;
    }
  });
}

/**
 * 1024x1024 Authentic Taiwanese Convenience Store T-Bar Suspended Acoustic Mineral-Fiber Ceiling (輕鋼架礦纖板)
 */
export function createCeilingTexture() {
  return makeCanvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, w, h);
    const step = 256;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        ctx.fillStyle = '#eaecf0';
        ctx.fillRect(x + 8, y + 8, step - 16, step - 16);
        for (let k = 0; k < 340; k++) {
          const px = x + 12 + Math.random() * (step - 24);
          const py = y + 12 + Math.random() * (step - 24);
          ctx.fillStyle = k % 4 === 0 ? 'rgba(71,85,105,0.26)' : 'rgba(100,116,139,0.14)';
          ctx.fillRect(px, py, k % 5 === 0 ? 7 : 3, 2.5);
        }
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.38)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 9, y + 9, step - 18, step - 18);
      }
    }
    ctx.fillStyle = '#9ca3af';
    for (let i = 0; i <= 1024; i += step) {
      ctx.fillRect(i - 6, 0, 12, h);
      ctx.fillRect(0, i - 6, w, 12);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(i - 2, 0, 4, h);
      ctx.fillRect(0, i - 2, w, 4);
      ctx.fillStyle = '#9ca3af';
    }
  }, 6, 4);
}

/**
 * 1024x1024 Ceiling T-Bar Grid & Acoustic Fissure Bump Map
 */
export function createCeilingBumpMap() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d8d8d8';
  ctx.fillRect(0, 0, 1024, 1024);
  const step = 256;
  for (let y = 0; y < 1024; y += step) {
    for (let x = 0; x < 1024; x += step) {
      ctx.fillStyle = '#707070';
      ctx.fillRect(x + 8, y + 8, step - 16, step - 16);
      ctx.fillStyle = '#b4b4b4';
      ctx.fillRect(x + 12, y + 12, step - 24, step - 24);
      for (let k = 0; k < 220; k++) {
        ctx.fillStyle = '#525252';
        ctx.fillRect(x + 14 + Math.random() * (step - 28), y + 14 + Math.random() * (step - 28), 6, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  return tex;
}

/**
 * Authentic Taiwanese Convenience Store Illuminated Back-Wall Hi-Café Beverage Menu Lightbox
 */
export function createHiCafeMenuTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1c120d');
    bg.addColorStop(1, '#291a12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const hdr = ctx.createLinearGradient(0, 0, w, 0);
    hdr.addColorStop(0, '#78350f');
    hdr.addColorStop(0.5, '#b45309');
    hdr.addColorStop(1, '#78350f');
    ctx.fillStyle = hdr;
    ctx.fillRect(0, 0, w, 86);

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'italic 900 44px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Hi-Café', 34, 58);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 30px sans-serif';
    ctx.fillText('現煮咖啡 ‧ 現萃茶飲 價目表', 215, 56);

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(w - 220, 44, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '700 20px sans-serif';
    ctx.fillText('冰飲', w - 202, 51);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(w - 115, 44, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('熱飲', w - 97, 51);

    const leftItems = [
      { name: '經典美式咖啡', en: 'Americano', ice: true, hot: true, m: '$35', l: '$45' },
      { name: '經典拿鐵咖啡', en: 'Café Latte', ice: true, hot: true, m: '$45', l: '$55' },
      { name: '焦糖瑪奇朵', en: 'Caramel Macchiato', ice: true, hot: true, m: '$55', l: '$65' },
      { name: '卡布奇諾', en: 'Cappuccino', ice: false, hot: true, m: '$45', l: '$55' },
      { name: '西西里風檸檬咖啡', en: 'Sicilian Lemon Coffee', ice: true, hot: false, m: '—', l: '$75' },
      { name: '重乳拿鐵', en: 'Rich Milk Latte', ice: true, hot: true, m: '$55', l: '$65' },
    ];
    const rightItems = [
      { name: '四季春青茶', en: 'Four Seasons Oolong', ice: true, hot: true, m: '$35', l: '$40' },
      { name: '經典紅茶拿鐵', en: 'Black Tea Latte', ice: true, hot: true, m: '$45', l: '$55' },
      { name: '黑糖珍珠撞奶', en: 'Brown Sugar Boba Milk', ice: true, hot: true, m: '—', l: '$60' },
      { name: '靜岡抹茶拿鐵', en: 'Matcha Latte', ice: true, hot: true, m: '$55', l: '$65' },
      { name: '皇家伯爵紅茶', en: 'Earl Grey Tea', ice: true, hot: true, m: '$35', l: '$45' },
      { name: '經典熱可可', en: 'Hot Chocolate', ice: false, hot: true, m: '$45', l: '$55' },
    ];

    const drawCol = (items, startX, colTitle) => {
      ctx.fillStyle = '#f59e0b';
      ctx.font = '900 22px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(colTitle, startX, 124);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('冰/熱', startX + 275, 124);
      ctx.fillText('中 M', startX + 355, 124);
      ctx.fillText('大 L', startX + 425, 124);

      ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(startX, 136); ctx.lineTo(startX + 455, 136); ctx.stroke();

      items.forEach((it, idx) => {
        const y = 178 + idx * 54;
        if (idx % 2 === 1) {
          ctx.fillStyle = 'rgba(255,255,255,0.04)';
          ctx.fillRect(startX - 6, y - 32, 468, 48);
        }
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 23px sans-serif';
        ctx.fillText(it.name, startX, y - 4);
        ctx.fillStyle = '#a8a29e';
        ctx.font = '600 13px sans-serif';
        ctx.fillText(it.en, startX, y + 12);

        if (it.ice) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.arc(startX + 263, y - 6, 7, 0, Math.PI * 2); ctx.fill();
        }
        if (it.hot) {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.arc(startX + 287, y - 6, 7, 0, Math.PI * 2); ctx.fill();
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde68a';
        ctx.font = '900 24px monospace';
        ctx.fillText(it.m, startX + 355, y);
        ctx.fillStyle = '#facc15';
        ctx.fillText(it.l, startX + 425, y);
      });
    };

    drawCol(leftItems, 32, '☕ 現煮研磨咖啡  COFFEE');
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(w / 2, 102); ctx.lineTo(w / 2, h - 22); ctx.stroke();
    drawCol(rightItems, w / 2 + 24, '🍵 現萃茶飲 ‧ 特調  TEA & SPECIAL');

    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, h - 32, w, 32);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '700 17px sans-serif';
    ctx.fillText('自備環保杯現折 $5 元  ‧  大夜班 00:00-06:00 咖啡第二杯半價', w / 2, h - 10);
  });
}

export function createIbonTopBannerTexture() {
  return makeCanvasTexture(512, 220, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0284c7');
    g.addColorStop(1, '#16a34a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ibon 便利生活站', w / 2, 92);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 32px sans-serif';
    ctx.fillText('高鐵取票 ‧ 繳費 ‧ 雲端列印 24H', w / 2, 162);
  });
}

export function createIbonScreenTexture() {
  return makeCanvasTexture(512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, w, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ibon 主選單  請點選服務項目', 20, 36);

    const tiles = [
      { t: '儲值 / 繳費', bg: '#ea580c' },
      { t: '購票 / 取票', bg: '#dc2626' },
      { t: '列印 / 掃描', bg: '#0284c7' },
      { t: '交貨便 / 寄件', bg: '#16a34a' },
      { t: '旅遊 / 交通', bg: '#7c3aed' },
      { t: '好康 / 紅利', bg: '#db2777' },
    ];
    tiles.forEach((tile, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const tx = 22 + col * 160;
      const ty = 78 + row * 140;
      ctx.fillStyle = tile.bg;
      ctx.beginPath(); ctx.roundRect(tx, ty, 146, 120, 14); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tile.t, tx + 73, ty + 68);
    });
  });
}

export function createEasyCardReaderTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 7;
    for (let r = 24; r <= 68; r += 22) {
      ctx.beginPath();
      ctx.arc(w / 2, 118, r, -Math.PI * 0.75, -Math.PI * 0.25);
      ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('悠遊卡 / icash', w / 2, 175);
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 20px sans-serif';
    ctx.fillText('請靠卡感應', w / 2, 212);
  });
}

export function createStoreSignTexture() {
  return makeCanvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, 14, w, 46);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 68, w, 120);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 196, w, 46);

    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 70px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('7-TWELVE  台北活網超商  24H', w / 2, 128);
    ctx.shadowBlur = 0;
  });
}

export function createWelcomeMatTexture() {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    }
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('歡 迎 光 臨', w / 2, 118);
    ctx.fillStyle = '#fde047';
    ctx.font = '700 32px sans-serif';
    ctx.fillText('WELCOME TO TAIPEI 24H', w / 2, 184);
  });
}

/**
 * 1024x1024 Ultra-Sharp Photorealistic Convenience Store Product Labels (360-degree front + nutrition facts + barcode)
 */
export function createProductLabelTexture(product) {
  return makeCanvasTexture(1024, 1024, (ctx) => {
    ctx.save();
    ctx.scale(2, 2);
    const w = 512;
    const h = 512;
    if (product.id === 'cola' || product.shape === 'can') {
      const bg = ctx.createLinearGradient(0, 0, w, 0);
      bg.addColorStop(0, '#991b1b');
      bg.addColorStop(0.28, '#dc2626');
      bg.addColorStop(0.5, '#ef4444');
      bg.addColorStop(0.75, '#dc2626');
      bg.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(0, 0, w, 16);
      ctx.fillRect(0, h - 18, w, 18);

      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      ctx.bezierCurveTo(w * 0.25, h * 0.56, w * 0.55, h * 0.84, w, h * 0.64);
      ctx.stroke();

      ctx.save();
      ctx.translate(w * 0.3, h * 0.48);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 6;
      ctx.font = 'italic 900 84px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.fillText('Coca-Cola', 0, 14);
      ctx.shadowBlur = 0;
      ctx.font = '700 22px sans-serif';
      ctx.fillStyle = '#fecaca';
      ctx.fillText('ORIGINAL TASTE', 0, 44);
      ctx.restore();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('330ml', w * 0.3, h - 34);
    } else if (product.id === 'bigwater' || product.shape === 'bottle') {
      const wGrad = ctx.createLinearGradient(0, 0, w, h);
      wGrad.addColorStop(0, '#0284c7');
      wGrad.addColorStop(0.5, '#38bdf8');
      wGrad.addColorStop(1, '#0ea5e9');
      ctx.fillStyle = wGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(224,242,254,0.45)';
      ctx.lineWidth = 18;
      ctx.beginPath(); ctx.arc(w * 0.2, h * 0.5, 160, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(w * 0.78, h * 0.4, 130, 0, Math.PI * 2); ctx.stroke();

      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      ctx.roundRect(w * 0.14, 48, w * 0.44, h - 96, 28);
      ctx.fill();
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '700 28px sans-serif';
      ctx.fillText('統 一', w * 0.36, 108);
      ctx.font = '900 108px Georgia, serif';
      ctx.fillText('PH', w * 0.36, 224);
      ctx.font = '900 112px Georgia, serif';
      ctx.fillText('9.0', w * 0.36, 336);
      ctx.font = '800 32px sans-serif';
      ctx.fillText('鹼性離子水', w * 0.36, 396);
      ctx.font = '600 20px sans-serif';
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('Alkaline Water 2000mL', w * 0.36, 434);
    } else if (product.id === 'noodle' || product.shape === 'cup') {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#f59e0b');
      grad.addColorStop(0.45, '#d97706');
      grad.addColorStop(1, '#b45309');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 0, w, 126);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 126); ctx.lineTo(w, 126); ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '900 84px serif';
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#fef08a';
      ctx.strokeText('滿漢大餐', w * 0.5, 225);
      ctx.fillStyle = '#3b1906';
      ctx.fillText('滿漢大餐', w * 0.5, 225);

      ctx.fillStyle = '#291509';
      ctx.fillRect(66, 265, w - 132, 74);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 5;
      ctx.strokeRect(66, 265, w - 132, 74);
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 44px serif';
      ctx.fillText('蔥燒牛肉麵', w * 0.5, 317);
      ctx.fillStyle = '#fed7aa';
      ctx.font = '700 20px sans-serif';
      ctx.fillText('Chilli Beef Flavor Instant Noodles', w * 0.5, 378);
    } else if (product.id === 'chips' || product.shape === 'bag') {
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(0, 0, w, h);
      for (let r = 340; r > 40; r -= 52) {
        ctx.fillStyle = (r / 52) % 2 === 0 ? '#a3e635' : '#65a30d';
        ctx.beginPath(); ctx.arc(w / 2, h * 0.36, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#4d7c0f';
      ctx.fillRect(0, 0, w, 28);
      ctx.strokeStyle = '#ecfccb';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 38); ctx.lineTo(w, 38); ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(w / 2, h * 0.38, 108, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(w / 2 - 118, h * 0.31, 236, 84, 18);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'italic 900 50px sans-serif';
      ctx.fillText("Lay's 樂事", w / 2, h * 0.415);

      ctx.fillStyle = '#14532d';
      ctx.font = '900 42px sans-serif';
      ctx.fillText('九州岩燒海苔', w / 2, h * 0.61);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(92, h * 0.64, w - 184, 52);
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 32px sans-serif';
      ctx.fillText('好康夾鏈包', w / 2, h * 0.715);

      ctx.fillStyle = '#1c1917';
      ctx.beginPath(); ctx.arc(140, h * 0.85, 72, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#14532d';
      ctx.fillRect(96, h * 0.78, 86, 62);
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.ellipse(370, h * 0.84, 56, 40, -0.3, 0, Math.PI * 2); ctx.fill();
    } else if (product.id === 'milktea' || product.shape === 'carton') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      const redGrad = ctx.createLinearGradient(0, 0, 0, h * 0.56);
      redGrad.addColorStop(0, '#991b1b');
      redGrad.addColorStop(1, '#b91c1c');
      ctx.fillStyle = redGrad;
      ctx.fillRect(0, 0, w, h * 0.55);

      ctx.fillStyle = '#16a34a';
      ctx.beginPath(); ctx.arc(118, 92, 34, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('義美', 118, 100);

      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(w / 2 + 26, 98, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fde047'; ctx.font = '900 54px serif';
      ctx.fillText('厚', w / 2 + 26, 117);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 62px serif';
      ctx.fillText('奶', w / 2 + 26, 196);
      ctx.fillText('茶', w / 2 + 26, 266);

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.55);
      ctx.quadraticCurveTo(w * 0.25, h * 0.47, w * 0.5, h * 0.54);
      ctx.quadraticCurveTo(w * 0.75, h * 0.45, w, h * 0.55);
      ctx.lineTo(w, h * 0.62); ctx.lineTo(0, h * 0.62); ctx.fill();

      ctx.fillStyle = '#a16207';
      ctx.font = '800 42px Georgia, serif';
      ctx.fillText('MILK TEA', w / 2, h * 0.66);
      ctx.font = '700 22px sans-serif';
      ctx.fillText('無添加奶精・香料', w / 2, h * 0.72);

      ctx.fillStyle = '#fecdd3';
      ctx.beginPath(); ctx.arc(w / 2, h * 0.85, 58, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9f1239';
      ctx.font = '900 38px sans-serif';
      ctx.fillText('50%', w / 2, h * 0.87);
      ctx.font = '700 16px sans-serif';
      ctx.fillText('乳製品含量以上', w / 2, h * 0.92);
    } else if (product.id === 'bento') {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, 0, w, 34);
      ctx.fillRect(0, h - 34, w, 34);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(110, h / 2, 72, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#18181b';
      ctx.textAlign = 'center';
      ctx.font = '900 48px serif';
      ctx.fillText('極饗', 110, h / 2 + 16);
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'left';
      ctx.font = '900 54px serif';
      ctx.fillText('奮起湖排骨便當', 200, h / 2 - 6);
      ctx.fillStyle = '#e5e7eb';
      ctx.font = '700 26px sans-serif';
      ctx.fillText('經典鐵路風味  ‧  7-TWELVE', 204, h / 2 + 46);
    } else if (product.id === 'greentea') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#14532d'); g.addColorStop(0.5, '#15803d'); g.addColorStop(1, '#166534');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#dcfce7'; ctx.fillRect(0, 20, w, 18); ctx.fillRect(0, h - 38, w, 18);
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
      ctx.font = '900 72px serif'; ctx.fillText('御茶園', w * 0.36, 180);
      ctx.fillStyle = '#fef08a'; ctx.font = '800 36px sans-serif'; ctx.fillText('特上無糖綠茶', w * 0.36, 260);
      ctx.fillStyle = '#bbf7d0'; ctx.font = '700 24px sans-serif'; ctx.fillText('台灣茶葉・新鮮回甘', w * 0.36, 330);
    } else if (product.id === 'blacktea') {
      ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, w, 86); ctx.fillRect(0, h - 76, w, 76);
      ctx.fillStyle = '#991b1b'; ctx.textAlign = 'center'; ctx.font = '900 40px serif'; ctx.fillText('統一麥香', w * 0.36, 58);
      ctx.fillStyle = '#fef08a'; ctx.font = '900 76px serif'; ctx.fillText('麥香紅茶', w * 0.36, 230);
      ctx.fillStyle = '#ffffff'; ctx.font = '700 28px sans-serif'; ctx.fillText('熟悉的麥香最對味', w * 0.36, 315);
    } else if (product.id === 'beer') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#eab308'); g.addColorStop(0.45, '#ca8a04'); g.addColorStop(1, '#15803d');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#15803d'; ctx.fillRect(0, 175, w, 125);
      ctx.fillStyle = '#fef08a'; ctx.textAlign = 'center'; ctx.font = '900 66px serif'; ctx.fillText('台灣金牌', w * 0.36, 252);
      ctx.fillStyle = '#ffffff'; ctx.font = '800 28px sans-serif'; ctx.fillText('GOLD MEDAL 500ml', w * 0.36, 355);
    } else if (product.id === 'coffee_can') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#451a03'); g.addColorStop(0.5, '#78350f'); g.addColorStop(1, '#291003');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fbbf24'; ctx.fillRect(0, 120, w, 14); ctx.fillRect(0, 320, w, 14);
      ctx.fillStyle = '#fef3c7'; ctx.textAlign = 'center'; ctx.font = '900 64px serif'; ctx.fillText('伯朗咖啡', w * 0.36, 225);
      ctx.fillStyle = '#fbbf24'; ctx.font = '800 26px sans-serif'; ctx.fillText('MR. BROWN CLASSIC', w * 0.36, 285);
    } else if (product.id === 'laike') {
      ctx.fillStyle = '#0284c7'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fef08a'; ctx.fillRect(0, 0, w, 72);
      ctx.fillStyle = '#0369a1'; ctx.textAlign = 'center'; ctx.font = '900 44px sans-serif'; ctx.fillText('來 一 客', w * 0.36, 52);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 64px serif'; ctx.fillText('鮮蝦魚板', w * 0.36, 225);
      ctx.fillStyle = '#fde047'; ctx.font = '700 28px sans-serif'; ctx.fillText('宵夜經典杯麵', w * 0.36, 300);
    } else if (product.id === 'pocky') {
      ctx.fillStyle = '#ec4899'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fce7f3'; ctx.fillRect(24, 24, w - 48, h - 48);
      ctx.fillStyle = '#db2777'; ctx.fillRect(42, 42, w - 84, 150);
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = 'italic 900 84px sans-serif'; ctx.fillText('Pocky', w / 2, 142);
      ctx.fillStyle = '#9d174d'; ctx.font = '900 48px sans-serif'; ctx.fillText('草莓果粒棒', w / 2, 290);
      ctx.fillStyle = '#be185d'; ctx.font = '700 26px sans-serif'; ctx.fillText('GLICO STRAWBERRY', w / 2, 360);
    } else if (product.id === 'bread') {
      ctx.fillStyle = '#d97706'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#92400e'; ctx.lineWidth = 8;
      for (let i = -w; i < w * 2; i += 56) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(i + h, 0); ctx.lineTo(i, h); ctx.stroke();
      }
    } else if (product.id === 'onigiri') {
      ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#dc2626'; ctx.fillRect(w / 2 - 22, 0, 44, h);
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.roundRect(80, 140, w - 160, 220, 22); ctx.fill();
      ctx.fillStyle = '#18181b'; ctx.textAlign = 'center'; ctx.font = '900 58px sans-serif'; ctx.fillText('鮪魚御飯糰', w / 2, 242);
      ctx.fillStyle = '#dc2626'; ctx.font = '800 32px sans-serif'; ctx.fillText('7-SELECT · $36', w / 2, 315);
    } else if (product.id === 'sandwich') {
      ctx.fillStyle = '#ea580c'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fef3c7'; ctx.fillRect(24, 24, w - 48, h - 48);
      ctx.fillStyle = '#9a3412'; ctx.textAlign = 'center'; ctx.font = '900 56px sans-serif'; ctx.fillText('總匯三明治', w / 2, 220);
      ctx.fillStyle = '#dc2626'; ctx.font = '800 34px sans-serif'; ctx.fillText('火腿・起司・嫩蛋', w / 2, 310);
    } else if (product.id === 'pasta') {
      ctx.fillStyle = '#b91c1c'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fef08a'; ctx.textAlign = 'center'; ctx.font = 'italic 900 68px Georgia, serif'; ctx.fillText('Ohlala', w / 2, 165);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 44px sans-serif'; ctx.fillText('起司奶油焗烤麵', w / 2, 275);
      ctx.fillStyle = '#fde047'; ctx.font = '700 28px sans-serif'; ctx.fillText('雙重切達牽絲起司', w / 2, 355);
    } else if (product.id === 'pudding') {
      ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#78350f'; ctx.fillRect(0, 0, w, 90);
      ctx.fillStyle = '#fef08a'; ctx.textAlign = 'center'; ctx.font = '900 44px sans-serif'; ctx.fillText('統 一', w / 2, 62);
      ctx.fillStyle = '#78350f'; ctx.font = '900 84px serif'; ctx.fillText('布 丁', w / 2, 260);
      ctx.fillStyle = '#b45309'; ctx.font = '800 32px sans-serif'; ctx.fillText('焦糖風味 100g', w / 2, 350);
    } else {
      ctx.fillStyle = product.color;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 52px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(product.name, w / 2, h / 2);
    }

    if (product.id !== 'bento' && product.id !== 'chips') {
      // Realistic Taiwan Nutrition Facts Panel (營養標示) on back/side of 360-deg wrap
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillRect(w - 166, 72, 146, 178);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(w - 166, 72, 146, 178);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(w - 166, 72, 146, 26);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('營 養 標 示', w - 93, 90);
      ctx.fillStyle = '#1e293b';
      ctx.font = '600 11px sans-serif';
      ctx.textAlign = 'left';
      const rows = [
        ['熱量', '139 大卡'],
        ['蛋白質', '0.0 公克'],
        ['脂肪', '0.0 公克'],
        ['碳水化合物', '34.8 公克'],
        ['糖', '34.8 公克'],
        ['鈉', '15 毫克'],
      ];
      rows.forEach(([k, v], i) => {
        const ry = 114 + i * 22;
        ctx.fillText(k, w - 158, ry);
        ctx.textAlign = 'right';
        ctx.fillText(v, w - 28, ry);
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(15,23,42,0.18)';
        ctx.fillRect(w - 160, ry + 5, 134, 1);
        ctx.fillStyle = '#1e293b';
      });

      // High-res Taiwan EAN-13 Barcode
      ctx.fillStyle = 'rgba(255,255,255,0.94)';
      ctx.fillRect(w - 162, h - 114, 142, 74);
      ctx.fillStyle = '#0f172a';
      for (let x = w - 152; x < w - 30; x += 4.5) {
        ctx.fillRect(x, h - 106, x % 9 < 3 ? 2.6 : 1.3, 46);
      }
      ctx.font = '700 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('4710088412031', w - 91, h - 48);
    }
    ctx.restore();
  });
}

export function createNoodleLidTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    const rad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 256);
    rad.addColorStop(0, '#fde047');
    rad.addColorStop(0.65, '#f59e0b');
    rad.addColorStop(1, '#b45309');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#b91c1c';
    ctx.beginPath(); ctx.arc(w / 2, 95, 115, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 6; ctx.stroke();

    ctx.fillStyle = '#7c2d12';
    ctx.beginPath(); ctx.arc(w / 2, 360, 165, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fef3c7';
    for (let i = 0; i < 18; i++) {
      ctx.fillRect(140 + i * 13, 305 + (i % 3) * 12, 28, 6);
    }
    ctx.fillStyle = '#451a03';
    ctx.beginPath(); ctx.ellipse(225, 325, 34, 18, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(295, 330, 32, 16, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.beginPath(); ctx.arc(258, 305, 22, 0, Math.PI * 2); ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = '900 74px serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#fef08a';
    ctx.strokeText('滿漢大餐', w / 2, 185);
    ctx.fillStyle = '#291509';
    ctx.fillText('滿漢大餐', w / 2, 185);

    ctx.fillStyle = '#291509';
    ctx.fillRect(108, 212, w - 216, 56);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
    ctx.strokeRect(108, 212, w - 216, 56);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 36px serif';
    ctx.fillText('蔥燒牛肉麵', w / 2, 252);
  });
}

export function createCurryFilmTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const grad = ctx.createLinearGradient(0, 0, w * 0.46, h);
    grad.addColorStop(0, '#c2410c');
    grad.addColorStop(1, '#9a3412');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w * 0.44, h);

    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(w * 0.43, 0, 8, h);

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(82, 84, 78, 78);
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
    ctx.strokeRect(82, 84, 78, 78);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = '900 22px serif';
    ctx.fillText('御料理', 121, 132);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px serif';
    ctx.fillText('爪 哇', 118, 240);
    ctx.font = '900 42px serif';
    ctx.fillText('咖哩飯', 118, 298);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(80, 326, 76, 30, 14); ctx.stroke();
    ctx.font = '700 18px sans-serif';
    ctx.fillText('中辛', 118, 347);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath(); ctx.roundRect(218, 342, 198, 84, 6); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.textAlign = 'left'; ctx.font = '900 18px sans-serif';
    ctx.fillText('爪哇咖哩飯  $115', 228, 366);
    for (let x = 232; x < 395; x += 5) {
      ctx.fillRect(x, 376, x % 10 === 0 ? 3 : 1.5, 36);
    }
  });
}

export function createTeaEggShellTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(69,26,3,0.35)' : 'rgba(217,178,130,0.28)';
      ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 14 + Math.random() * 28, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#291003';
    ctx.lineWidth = 2.5;
    for (let c = 0; c < 18; c++) {
      let x = Math.random() * w;
      let y = Math.random() * h;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (Math.random() - 0.5) * 60;
        y += (Math.random() - 0.5) * 60;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

export function createTeaEggPotWrapTexture() {
  return makeCanvasTexture(512, 192, (ctx, w, h) => {
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(156, 36, 200, 120);
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 6;
    ctx.strokeRect(160, 40, 192, 112);
    ctx.fillStyle = '#dc2626'; ctx.textAlign = 'center'; ctx.font = '900 32px sans-serif';
    ctx.fillText('⚠ 高溫小心', 256, 86);
    ctx.fillStyle = '#78350f'; ctx.font = '900 34px serif';
    ctx.fillText('秘製茶葉蛋', 256, 134);
  });
}

export function createPosKeypadTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    const cols = 6;
    const rows = 5;
    const pad = 12;
    const kw = (w - pad * 2) / cols;
    const kh = (h - pad * 2) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r >= 3 && c >= 4) continue;
        const x = pad + c * kw + 2;
        const y = pad + r * kh + 2;
        ctx.fillStyle = c === 0 ? '#fecdd3' : r === 0 && c === 1 ? '#bbf7d0' : '#f9fafb';
        ctx.fillRect(x, y, kw - 4, kh - 4);
        ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, kw - 4, kh - 4);
      }
    }
    const bx = pad + 4 * kw + 2;
    const by = pad + 3 * kh + 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx, by, kw * 2 - 4, kh * 2 - 4);
    ctx.strokeStyle = '#374151'; ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, kw * 2 - 4, kh * 2 - 4);
    ctx.fillStyle = '#111827'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('現 金', bx + kw - 2, by + kh + 6);
  });
}

/**
 * Unmistakable High-Res Real Car Brand Emblems (BMW / Mercedes-Benz / Toyota / Honda)
 */
export function createCarEmblemTexture(brand = 'bmw') {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;

    if (brand === 'bmw') {
      // Iconic BMW Roundel (Silver ring -> Black ring -> 4 Blue/White quadrants)
      ctx.beginPath(); ctx.arc(cx, cy, 118, 0, Math.PI * 2);
      ctx.fillStyle = '#e2e8f0'; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, 108, 0, Math.PI * 2);
      ctx.fillStyle = '#09090b'; ctx.fill();

      // Inner blue & white propellers
      const r = 74;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, Math.PI, Math.PI * 1.5); ctx.closePath();
      ctx.fillStyle = '#0284c7'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, 0, Math.PI * 0.5); ctx.closePath();
      ctx.fillStyle = '#0284c7'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, Math.PI * 1.5, Math.PI * 2); ctx.closePath();
      ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, Math.PI * 0.5, Math.PI); ctx.closePath();
      ctx.fillStyle = '#ffffff'; ctx.fill();

      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = '900 28px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('B   M   W', cx, 46);
    } else if (brand === 'benz') {
      // Iconic Mercedes-Benz 3-Pointed Star inside chrome ring
      ctx.beginPath(); ctx.arc(cx, cy, 116, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a'; ctx.fill();
      ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(cx, cy, 104, 0, Math.PI * 2); ctx.stroke();

      // 3-pointed star
      ctx.fillStyle = '#f8fafc';
      for (let i = 0; i < 3; i++) {
        const ang = -Math.PI / 2 + i * ((Math.PI * 2) / 3);
        const tipX = cx + Math.cos(ang) * 98;
        const tipY = cy + Math.sin(ang) * 98;
        const leftX = cx + Math.cos(ang + 1.05) * 18;
        const leftY = cy + Math.sin(ang + 1.05) * 18;
        const rightX = cx + Math.cos(ang - 1.05) * 18;
        const rightY = cy + Math.sin(ang - 1.05) * 18;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(leftX, leftY);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(rightX, rightY);
        ctx.closePath();
        ctx.fill();
      }
    } else if (brand === 'toyota' || brand === 'toyota_taxi') {
      // Iconic Toyota Three Interlocking Chrome Ovals
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.ellipse(cx, cy, 116, 78, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.ellipse(cx, cy, 104, 66, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.ellipse(cx, cy, 28, 62, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy - 22, 66, 22, 0, 0, Math.PI * 2); ctx.stroke();
    } else {
      // Iconic Honda Silver "H" Badge
      ctx.fillStyle = '#111827';
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.roundRect(24, 34, w - 48, h - 68, 28);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      // Sculpted Honda H
      ctx.beginPath();
      ctx.moveTo(64, 62); ctx.lineTo(94, 62); ctx.lineTo(100, 118);
      ctx.lineTo(156, 118); ctx.lineTo(162, 62); ctx.lineTo(192, 62);
      ctx.lineTo(178, 196); ctx.lineTo(148, 196); ctx.lineTo(152, 144);
      ctx.lineTo(104, 144); ctx.lineTo(108, 196); ctx.lineTo(78, 196);
      ctx.closePath();
      ctx.fill();
    }
  });
}

export function createStorePosterTexture(title, sub, bgColor = '#dc2626', accentColor = '#fde047') {
  return makeCanvasTexture(256, 384, (ctx, w, h) => {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = accentColor;
    ctx.fillRect(20, 26, w - 40, 54);
    ctx.fillStyle = '#111827';
    ctx.font = '900 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('限時特惠', w / 2, 63);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px sans-serif';
    ctx.fillText(title, w / 2, 168);
    ctx.fillStyle = accentColor;
    ctx.font = '900 34px sans-serif';
    ctx.fillText(sub, w / 2, 245);

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '700 20px sans-serif';
    ctx.fillText('7-TWELVE 大夜班限定', w / 2, 336);
  });
}

export function createAisleSignTexture(title, sub, bgColor = '#15803d') {
  return makeCanvasTexture(512, 160, (ctx, w, h) => {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, h - 18, w, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, w / 2, 74);
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 26px sans-serif';
    ctx.fillText(sub, w / 2, 122);
  });
}

export function createShutterTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = y % 32 === 0 ? '#788598' : '#526075';
      ctx.fillRect(0, y, w, 12);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, y + 12, w, 4);
    }
  }, 2, 2);
}

export function createGreenSidewalkTexture() {
  return makeCanvasTexture(1024, 1024, (ctx) => {
    ctx.save();
    ctx.scale(2, 2);
    const w = 512;
    const h = 512;
    ctx.fillStyle = '#1b8a4b';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2.5, 2.5);
    }
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 10, w, 16);
    ctx.fillRect(0, h - 26, w, 16);

    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.beginPath(); ctx.arc(140, 210, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(126, 240, 28, 72);
    ctx.strokeStyle = 'rgba(255,255,255,0.94)';
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(132, 310); ctx.lineTo(114, 368); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(148, 310); ctx.lineTo(166, 368); ctx.stroke();

    ctx.font = '900 58px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('人行道', 200, 295);
    ctx.restore();
  }, 8, 1);
}

export function createRoadTexture() {
  return makeCanvasTexture(2048, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#1d222c';
    ctx.fillRect(0, 0, w, h);
    // Asphalt wear tracks & dark oil slick bands
    ctx.fillStyle = 'rgba(11, 14, 20, 0.42)';
    ctx.fillRect(0, 185, w, 130);
    ctx.fillRect(0, h - 315, w, 130);
    // Fine aggregate gravel grain
    for (let i = 0; i < 16000; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.038)' : 'rgba(0,0,0,0.11)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2.5, 2.5);
    }
    // Subtle asphalt tar repair cracks
    ctx.strokeStyle = 'rgba(9, 11, 15, 0.72)';
    ctx.lineWidth = 5;
    for (let c = 0; c < 4; c++) {
      let cx = 200 + c * 460;
      let cy = 120 + (c % 2) * 520;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += 55 + Math.random() * 40;
        cy += (Math.random() - 0.5) * 80;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
    // Double yellow center line
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, h / 2 - 26, w, 18);
    ctx.fillRect(0, h / 2 + 8, w, 18);
    // Red no-parking curb lines on both edges
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 18, w, 24);
    ctx.fillRect(0, h - 42, w, 24);
    // White shoulder lines
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.fillRect(0, 52, w, 14);
    ctx.fillRect(0, h - 66, w, 14);
    // Taipei painted straight+right lane arrows
    ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
    ctx.fillRect(420, 236, 210, 30);
    ctx.beginPath(); ctx.moveTo(630, 204); ctx.lineTo(718, 251); ctx.lineTo(630, 298); ctx.fill();
    ctx.fillRect(1380, h - 266, 210, 30);
    ctx.beginPath(); ctx.moveTo(1380, h - 298); ctx.lineTo(1292, h - 251); ctx.lineTo(1380, h - 204); ctx.fill();
    // Taiwanese cast-iron manhole cover with diamond grid & Taipei Water text ring
    const mx = 1520;
    const my = 350;
    ctx.fillStyle = '#2b323f';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(mx, my, 58, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(mx, my, 42, 0, Math.PI * 2); ctx.stroke();
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(mx + Math.cos(ang) * 18, my + Math.sin(ang) * 18); ctx.lineTo(mx + Math.cos(ang) * 52, my + Math.sin(ang) * 52); ctx.stroke();
    }
  }, 4, 1);
}

/**
 * 1024x512 Wet/Oily Night Taipei Asphalt Roughness Map (reflects neon signs & car headlights like ray-tracing!)
 */
export function createRoadRoughnessMap() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b8b8b8';
  ctx.fillRect(0, 0, 1024, 512);
  // Glossy damp tire-track reflection corridors
  const g1 = ctx.createLinearGradient(0, 80, 0, 170);
  g1.addColorStop(0, '#b8b8b8'); g1.addColorStop(0.5, '#303030'); g1.addColorStop(1, '#b8b8b8');
  ctx.fillStyle = g1; ctx.fillRect(0, 80, 1024, 90);
  const g2 = ctx.createLinearGradient(0, 340, 0, 430);
  g2.addColorStop(0, '#b8b8b8'); g2.addColorStop(0.5, '#343434'); g2.addColorStop(1, '#b8b8b8');
  ctx.fillStyle = g2; ctx.fillRect(0, 340, 1024, 90);
  // Organic damp night puddles along gutters & intersection
  for (let i = 0; i < 22; i++) {
    const px = Math.random() * 1024;
    const py = i % 3 === 0 ? 35 + Math.random() * 55 : 100 + Math.random() * 320;
    const rx = 40 + Math.random() * 90;
    const ry = 18 + Math.random() * 38;
    const pg = ctx.createRadialGradient(px, py, 4, px, py, rx);
    pg.addColorStop(0, 'rgba(24,24,24,0.85)');
    pg.addColorStop(1, 'rgba(184,184,184,0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

export function createTaipeiBuildingTexture(baseColor = '#475569') {
  return makeCanvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, w, h);
    // High-Res Weathered Taipei 二丁掛 exterior ceramic tiles
    for (let y = 0; y < h; y += 22) {
      for (let x = 0; x < w; x += 44) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.07)';
        ctx.fillRect(x + 2, y + 2, 40, 18);
      }
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.26)';
    ctx.lineWidth = 2.5;
    for (let y = 0; y < h; y += 22) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    for (let x = 0; x < w; x += 44) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    // Subtle vertical Taipei monsoon rain streaks under ledges
    for (let s = 0; s < 45; s++) {
      const sx = Math.random() * w;
      const sg = ctx.createLinearGradient(sx, 0, sx, h);
      sg.addColorStop(0, 'rgba(0,0,0,0.12)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(sx, 0, 6 + Math.random() * 14, h);
    }
    // Windows with curtains, aluminum frames, iron security grilles & concrete sills
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        const wx = 68 + col * 312;
        const wy = 48 + row * 244;
        const lit = Math.random() > 0.38;
        if (lit) {
          const wg = ctx.createLinearGradient(wx, wy, wx, wy + 156);
          wg.addColorStop(0, '#fef3c7');
          wg.addColorStop(0.6, '#fde68a');
          wg.addColorStop(1, '#d97706');
          ctx.fillStyle = wg;
        } else {
          const dg = ctx.createLinearGradient(wx, wy, wx + 224, wy + 156);
          dg.addColorStop(0, '#0f172a');
          dg.addColorStop(1, '#1e293b');
          ctx.fillStyle = dg;
        }
        ctx.fillRect(wx, wy, 224, 156);
        // Interior curtain silhouette
        ctx.fillStyle = lit ? 'rgba(180,83,9,0.22)' : 'rgba(255,255,255,0.04)';
        ctx.fillRect(wx, wy, 48, 156);
        ctx.fillRect(wx + 176, wy, 48, 156);
        // Aluminum window frame & center mullion
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 10;
        ctx.strokeRect(wx, wy, 224, 156);
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(wx + 112, wy); ctx.lineTo(wx + 112, wy + 156); ctx.stroke();
        // Iron security bars (防盜鐵窗)
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3.5;
        for (let b = wx + 32; b < wx + 224; b += 32) {
          ctx.beginPath(); ctx.moveTo(b, wy); ctx.lineTo(b, wy + 156); ctx.stroke();
        }
        // Concrete sill + shadow
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(wx - 12, wy + 156, 248, 18);
        ctx.fillStyle = 'rgba(0,0,0,0.26)';
        ctx.fillRect(wx - 8, wy + 174, 240, 14);
      }
    }
  }, 1, 1);
}

export function createLicensePlateTexture(plateText = 'ABC-8989') {
  return makeCanvasTexture(512, 192, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 88px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plateText, w / 2, h / 2 + 6);
  });
}

export function createPosScreenTexture() {
  return makeCanvasTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('POS 結帳系統 - 台北大夜班', 18, 31);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(16, 62, 290, 236);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('請使用掃碼機掃描', 28, 120);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('左鍵開啟收銀抽屜', 28, 170);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(326 + c * 56, 64 + r * 58, 48, 48);
      }
    }
  });
}

export function createNeonSignTexture(text, bgColor = '#1e1b4b', fgColor = '#fde047') {
  return makeCanvasTexture(512, 1024, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, bgColor);
    bg.addColorStop(1, '#090d16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fgColor;
    ctx.lineWidth = 18;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, w - 72, h - 72);
    ctx.shadowColor = fgColor;
    ctx.shadowBlur = 24;
    ctx.fillStyle = fgColor;
    ctx.font = '900 132px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = [...text];
    const spacing = (h - 160) / Math.max(chars.length, 1);
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, w / 2, 115 + spacing * idx + spacing * 0.35);
    });
    ctx.shadowBlur = 0;
  });
}

/**
 * 1024x256 Authentic Taiwanese Horizontal Illuminated Arcade Shopfront Signboard (橫招)
 */
export function createHorizontalShopSignTexture(title, sub, bgColor = '#991b1b', fgColor = '#fef08a', accent = '#f97316') {
  return makeCanvasTexture(1024, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, bgColor);
    g.addColorStop(0.5, bgColor);
    g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, 20);
    ctx.fillRect(0, h - 20, w, 20);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 28, w - 28, h - 56);
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = fgColor;
    ctx.font = '900 88px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, w / 2, 108);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 34px sans-serif';
    ctx.fillText(sub, w / 2, 192);
  });
}

/**
 * 512x128 Authentic Taipei Green Road Name Signboard (台北市路名牌)
 */
export function createStreetNameSignTexture(zh = '忠孝東路四段', en = 'Sec. 4, Zhongxiao E. Rd.') {
  return makeCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 50px sans-serif';
    ctx.fillText(zh, w / 2, 62);
    ctx.font = '700 22px sans-serif';
    ctx.fillText(en, w / 2, 104);
  });
}

export function createFaceTexture(mood = 'normal') {
  return makeCanvasTexture(1024, 1024, (ctx) => {
    ctx.save();
    ctx.scale(2, 2);
    const w = 512;
    const h = 512;
    // Natural warm skin base with subtle forehead, cheekbone & jaw shading
    const skinGrad = ctx.createRadialGradient(w * 0.5, h * 0.44, 40, w * 0.5, h * 0.5, 290);
    skinGrad.addColorStop(0, '#f7d5b7');
    skinGrad.addColorStop(0.65, '#ecc19c');
    skinGrad.addColorStop(1, '#d49f78');
    ctx.fillStyle = skinGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle soft cheek warmth & under-eye contour
    const blushL = ctx.createRadialGradient(140, 295, 6, 140, 295, 58);
    blushL.addColorStop(0, 'rgba(225, 112, 112, 0.22)');
    blushL.addColorStop(1, 'rgba(225, 112, 112, 0)');
    ctx.fillStyle = blushL;
    ctx.fillRect(70, 230, 140, 140);

    const blushR = ctx.createRadialGradient(372, 295, 6, 372, 295, 58);
    blushR.addColorStop(0, 'rgba(225, 112, 112, 0.22)');
    blushR.addColorStop(1, 'rgba(225, 112, 112, 0)');
    ctx.fillStyle = blushR;
    ctx.fillRect(302, 230, 140, 140);

    // Nose bridge highlight & nostrils shadow
    ctx.fillStyle = 'rgba(255, 245, 235, 0.24)';
    ctx.beginPath();
    ctx.ellipse(256, 265, 12, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(138, 86, 56, 0.28)';
    ctx.beginPath();
    ctx.ellipse(244, 306, 7, 4, 0.25, 0, Math.PI * 2);
    ctx.ellipse(268, 306, 7, 4, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Helper to draw realistic almond eye with sclera, iris, pupil, catchlights & upper lash line
    const drawEye = (cx, cy, openScale = 1.0) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - 42, cy);
      ctx.quadraticCurveTo(cx, cy - 26 * openScale, cx + 42, cy);
      ctx.quadraticCurveTo(cx, cy + 20 * openScale, cx - 42, cy);
      ctx.closePath();
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.clip();

      const irisGrad = ctx.createRadialGradient(cx, cy, 3, cx, cy, 19);
      irisGrad.addColorStop(0, '#1e1b18');
      irisGrad.addColorStop(0.45, '#422006');
      irisGrad.addColorStop(1, '#1c1917');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 18 * (mood === 'scared' ? 0.72 : 1.0), 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(cx, cy, 8.5 * (mood === 'scared' ? 0.75 : 1.0), 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + 6, cy - 6, 4.2, 0, Math.PI * 2);
      ctx.arc(cx - 5, cy + 5, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 43, cy + 2);
      ctx.quadraticCurveTo(cx, cy - 28 * openScale, cx + 43, cy + 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(120, 74, 48, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 34, cy - 14 * openScale);
      ctx.quadraticCurveTo(cx, cy - 34 * openScale, cx + 34, cy - 14 * openScale);
      ctx.stroke();
    };

    if (mood === 'scared') {
      drawEye(172, 224, 1.28);
      drawEye(340, 224, 1.28);
      ctx.strokeStyle = '#291c14';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(124, 186); ctx.quadraticCurveTo(172, 160, 214, 174); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(388, 186); ctx.quadraticCurveTo(340, 160, 298, 174); ctx.stroke();
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath(); ctx.ellipse(256, 376, 36, 44, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(232, 338, 48, 12);
    } else if (mood === 'angry') {
      drawEye(172, 232, 0.85);
      drawEye(340, 232, 0.85);
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(120, 182); ctx.lineTo(222, 206); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(392, 182); ctx.lineTo(290, 206); ctx.stroke();
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(212, 382);
      ctx.quadraticCurveTo(256, 354, 300, 382);
      ctx.stroke();
    } else {
      drawEye(172, 228, 1.0);
      drawEye(340, 228, 1.0);
      ctx.strokeStyle = '#291c14';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(124, 188); ctx.quadraticCurveTo(172, 172, 218, 188); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(388, 188); ctx.quadraticCurveTo(340, 172, 294, 188); ctx.stroke();
      ctx.fillStyle = '#c27164';
      ctx.beginPath();
      ctx.moveTo(212, 368);
      ctx.quadraticCurveTo(256, 358, 300, 368);
      ctx.quadraticCurveTo(256, 392, 212, 368);
      ctx.fill();
      ctx.strokeStyle = '#884339';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(214, 369);
      ctx.quadraticCurveTo(256, 379, 298, 369);
      ctx.stroke();
    }
    ctx.restore();
  });
}

export function drawParodyMagazinePage(canvas, pageIndex) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#fdf4ff';
  ctx.fillRect(0, 0, w, h);

  const spineGrad = ctx.createLinearGradient(w / 2 - 24, 0, w / 2 + 24, 0);
  spineGrad.addColorStop(0, 'rgba(0,0,0,0)');
  spineGrad.addColorStop(0.5, 'rgba(0,0,0,0.28)');
  spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(w / 2 - 24, 0, 48, h);

  const pages = [
    {
      leftTitle: '《大夜班深夜週刊》NO.487',
      leftSub: '震驚！信義區神秘網紅私下竟然...',
      rightTitle: '【超巨聖光護體】期末簡報安全版',
      rightBody: ['本頁因過於刺激，已自動啟動', '「中華民國活網聖光馬賽克」', '保護現場教授與評審的眼睛！', '（點下一頁看更多離譜八卦）'],
      banner: '18+ 惡搞擦邊特刊（其實全打碼）',
    },
    {
      leftTitle: '獨家直擊！C300 89 哥的秘密',
      leftSub: '加油永遠只加 300 元的真實原因',
      rightTitle: '【深夜泳裝寫真？】',
      rightBody: ['你以為會有泳裝照嗎？', '並沒有！只有一顆發光的茶葉蛋', '與兩行大字：「專心上班結帳！」', '店長正在你背後看你摸魚。'],
      banner: '聖光亮度 +999% 絕對合規',
    },
    {
      leftTitle: '台北街頭生存圖鑑',
      leftSub: '如何用 2000ml 鹼性大水驅趕違停',
      rightTitle: '【極致擦邊：超商微波爐秘辛】',
      rightBody: ['客人：「幫我按 7 號」', '店員：「叫你自己回家微波！」', '專家實測：直接拒絕有 99% 機率', '觸發一星負評與店長召喚陣。'],
      banner: '活網特派員實測報導',
    },
    {
      leftTitle: '封底廣告：大夜班軍火庫',
      leftSub: '從高壓水槍到拆店火箭炮一應俱全',
      rightTitle: '【買武器打 BOSS 攻略】',
      rightBody: ['Lv.3 解鎖水槍（0傷純羞辱）＆手槍', 'Lv.4 解鎖超頻雷射槍（秒殺）', 'Lv.5 解鎖終極拆店火箭炮', '※ 炸爛整間店記得按右上角修復'],
      banner: '本雜誌由台北大夜班工會贊助',
    },
  ];

  const p = pages[pageIndex % pages.length];

  ctx.fillStyle = '#db2777';
  ctx.fillRect(24, 24, w / 2 - 48, 44);
  ctx.fillStyle = '#fff';
  ctx.font = '900 18px sans-serif';
  ctx.fillText(p.banner, 36, 52);

  ctx.fillStyle = '#1e1b4b';
  ctx.font = '900 26px sans-serif';
  ctx.fillText(p.leftTitle, 28, 112);
  ctx.fillStyle = '#be185d';
  ctx.font = '700 16px sans-serif';
  ctx.fillText(p.leftSub, 28, 146);

  const grad = ctx.createRadialGradient(195, 290, 12, 195, 290, 125);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#fef08a');
  grad.addColorStop(1, '#f472b6');
  ctx.fillStyle = grad;
  ctx.fillRect(36, 176, 316, 236);
  ctx.strokeStyle = '#db2777';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 176, 316, 236);
  ctx.fillStyle = '#831843';
  ctx.font = '900 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✨ 活網聖光打碼 ✨', 194, 296);
  ctx.font = '700 15px sans-serif';
  ctx.fillText('（期末報告安心展示專用）', 194, 330);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 22px sans-serif';
  ctx.fillText(p.rightTitle, w / 2 + 28, 86);
  ctx.fillStyle = '#334155';
  ctx.font = '600 17px sans-serif';
  p.rightBody.forEach((line, i) => {
    ctx.fillText(line, w / 2 + 28, 148 + i * 44);
  });

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 13px monospace';
  ctx.fillText(`PAGE ${pageIndex + 1} / ${pages.length}`, w - 130, h - 22);
}
