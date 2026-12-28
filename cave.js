// Текстуры пещеры: вход-бездна, мокрый пол, грубая стена со сталактитами и выход с лучами

import { mulberry32, drawWrappedEllipse } from './noise.js';

function drawWrappedGradEllipse(ctx, size, x, y, rx, ry, rot, cLight, cMid, cDark) {
  const offsets = [-size, 0, size];
  for (const ox of offsets) {
    for (const oy of offsets) {
      const px = x + ox;
      const py = y + oy;
      if (px + rx < 0 || px - rx > size || py + ry < 0 || py - ry > size) continue;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);

      const grad = ctx.createLinearGradient(-rx, -ry, rx, ry);
      grad.addColorStop(0, cLight);
      grad.addColorStop(0.5, cMid);
      grad.addColorStop(1, cDark);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawWrappedPolyline(ctx, size, points, width, color) {
  const offsets = [-size, 0, size];
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const ox of offsets) {
    for (const oy of offsets) {
      ctx.beginPath();
      points.forEach((p, idx) => {
        const x = p.x + ox;
        const y = p.y + oy;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWrappedShard(ctx, size, x, y, r, rot, fillColor, edgeColor) {
  const offsets = [-size, 0, size];
  for (const ox of offsets) {
    for (const oy of offsets) {
      const px = x + ox;
      const py = y + oy;
      if (px + r < 0 || px - r > size || py + r < 0 || py - r > size) continue;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.9, r * 0.72);
      ctx.lineTo(-r * 0.85, r * 0.52);
      ctx.closePath();
      ctx.fillStyle = fillColor;
      ctx.fill();
      if (edgeColor) {
        ctx.strokeStyle = edgeColor;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

function buildCaveHoleVariant(variant, seed) {
  const size = 420;
  const cx = 210;
  const cy = 214;

  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const rx = variant === 1 ? 106 : 114;
  const ry = variant === 1 ? 90 : 86;

  const holeCanvas = document.createElement('canvas');
  holeCanvas.width = size;
  holeCanvas.height = size;
  const hctx = holeCanvas.getContext('2d');

  hctx.save();
  hctx.beginPath();
  hctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  hctx.fillStyle = '#07090C';
  hctx.fill();
  hctx.clip();

  const smoothGrad = hctx.createLinearGradient(0, cy - ry, 0, cy + ry);
  smoothGrad.addColorStop(0, '#050608');
  smoothGrad.addColorStop(0.45, '#0D1218');
  smoothGrad.addColorStop(0.82, '#1E2833');
  smoothGrad.addColorStop(1, '#313F4D');
  hctx.fillStyle = smoothGrad;
  hctx.fillRect(cx - rx - 10, cy - ry - 10, rx * 2 + 20, ry * 2 + 20);

  const floorBlob = hctx.createRadialGradient(
    cx + (variant === 1 ? 10 : -8),
    cy + ry * 0.56,
    rx * 0.08,
    cx + (variant === 1 ? 10 : -8),
    cy + ry * 0.56,
    rx * 0.68
  );
  floorBlob.addColorStop(0, 'rgba(92, 108, 122, 0.34)');
  floorBlob.addColorStop(0.55, 'rgba(58, 71, 84, 0.16)');
  floorBlob.addColorStop(1, 'rgba(20, 26, 32, 0)');
  hctx.fillStyle = floorBlob;
  hctx.beginPath();
  hctx.ellipse(
    cx + (variant === 1 ? 10 : -8),
    cy + ry * 0.56,
    rx * 0.68,
    ry * 0.38,
    0,
    0,
    Math.PI * 2
  );
  hctx.fill();

  const centerDark = hctx.createRadialGradient(cx, cy - ry * 0.12, rx * 0.08, cx, cy, rx * 0.78);
  centerDark.addColorStop(0, 'rgba(3, 4, 6, 0.85)');
  centerDark.addColorStop(0.65, 'rgba(5, 7, 10, 0.35)');
  centerDark.addColorStop(1, 'rgba(5, 7, 10, 0)');
  hctx.fillStyle = centerDark;
  hctx.fillRect(cx - rx - 10, cy - ry - 10, rx * 2 + 20, ry * 2 + 20);

  hctx.restore();

  hctx.globalCompositeOperation = 'destination-in';
  const edgeMask = hctx.createRadialGradient(cx, cy, rx * 0.55, cx, cy, rx * 1.06);
  edgeMask.addColorStop(0, 'rgba(0, 0, 0, 1)');
  edgeMask.addColorStop(0.82, 'rgba(0, 0, 0, 0.94)');
  edgeMask.addColorStop(1, 'rgba(0, 0, 0, 0)');
  hctx.fillStyle = edgeMask;
  hctx.fillRect(0, 0, size, size);

  ctx.drawImage(holeCanvas, 0, 0);

  return c;
}

export function createCaveHoleSprites(seed = 281226) {
  return [0, 1].map((variant) => buildCaveHoleVariant(variant, seed));
}

export function createCaveHoleSprite(seed = 281226) {
  return buildCaveHoleVariant(0, seed);
}

export function createCaveFloorTile(seed = 281226) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = mulberry32((seed ^ 0x51a7) >>> 0);

  // 1. Холодная серо-синяя база
  ctx.fillStyle = '#2A333C';
  ctx.fillRect(0, 0, size, size);

  // 2. Пятна с приглушённой зеленцой и сыростью/бурым оттенком
  for (let i = 0; i < 6; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rx = 20 + rng() * 18;
    const ry = 14 + rng() * 13;
    const rot = rng() * Math.PI;
    const moss = i % 3 === 0;
    const damp = i % 3 === 1;

    drawWrappedGradEllipse(
      ctx,
      size,
      x,
      y,
      rx,
      ry,
      rot,
      moss ? 'rgba(66, 94, 72, 0.22)' : damp ? 'rgba(68, 86, 108, 0.20)' : 'rgba(84, 72, 58, 0.18)',
      'rgba(44, 54, 64, 0.18)',
      'rgba(24, 30, 36, 0.24)'
    );
  }

  // 3. 2-3 ломаные трещины через тайл
  for (let i = 0; i < 3; i++) {
    const pts = [];
    let x = rng() * size;
    let y = rng() * size;
    const segs = 5;
    for (let s = 0; s <= segs; s++) {
      pts.push({ x, y });
      x += (rng() - 0.35) * 26;
      y += (rng() - 0.35) * 26;
    }
    drawWrappedPolyline(ctx, size, pts, 1.4, 'rgba(12, 16, 20, 0.65)');
  }

  // 4. Редкие мелкие осколки
  for (let i = 0; i < 3; i++) {
    drawWrappedShard(
      ctx,
      size,
      rng() * size,
      rng() * size,
      3.5 + rng() * 2.5,
      rng() * Math.PI * 2,
      'rgba(22, 27, 32, 0.72)',
      'rgba(155, 176, 192, 0.35)'
    );
  }

  // 5. Влажные блики и редкий шум
  for (let i = 0; i < 10; i++) {
    drawWrappedEllipse(
      ctx,
      size,
      rng() * size,
      rng() * size,
      3.2 + rng() * 2.4,
      1.1 + rng() * 0.9,
      rng() * Math.PI,
      'rgba(196, 222, 236, 0.24)'
    );
  }

  for (let i = 0; i < 36; i++) {
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 152, 168, 0.12)' : 'rgba(16, 20, 24, 0.20)';
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  return c;
}

export function createCaveWallTile(seed = 281226) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = mulberry32((seed ^ 0x9e37) >>> 0);

  // 1. База темнее и холоднее пола
  ctx.fillStyle = '#171D26';
  ctx.fillRect(0, 0, size, size);

  // 2. Рваные глыбы с голубоватыми бликами
  const blocks = [
    { x: 28, y: 36, rx: 30, ry: 23, rot: -0.2 },
    { x: 96, y: 34, rx: 28, ry: 22, rot: 0.16 },
    { x: 34, y: 98, rx: 28, ry: 22, rot: 0.22 },
    { x: 98, y: 96, rx: 30, ry: 23, rot: -0.15 },
  ];

  for (const b of blocks) {
    const jx = b.x + (rng() - 0.5) * 8;
    const jy = b.y + (rng() - 0.5) * 8;
    drawWrappedGradEllipse(
      ctx,
      size,
      jx,
      jy,
      b.rx,
      b.ry,
      b.rot,
      'rgba(116, 138, 162, 0.26)',
      'rgba(40, 49, 64, 0.36)',
      'rgba(14, 18, 28, 0.54)'
    );

    drawWrappedEllipse(
      ctx,
      size,
      jx - b.rx * 0.2,
      jy - b.ry * 0.25,
      b.rx * 0.4,
      b.ry * 0.16,
      b.rot - 0.1,
      'rgba(176, 202, 224, 0.20)'
    );
  }

  // 3. Тёмно-синие/фиолетовые щели
  for (let i = 0; i < 3; i++) {
    const startX = rng() * size;
    const startY = rng() * size;
    const pts = [];
    for (let s = 0; s <= 5; s++) {
      pts.push({
        x: startX + (s / 5) * 52 + (rng() - 0.5) * 12,
        y: startY + Math.sin(s * 1.5 + i) * 10 + (rng() - 0.5) * 7,
      });
    }
    drawWrappedPolyline(ctx, size, pts, 2.4, 'rgba(34, 28, 62, 0.85)');
  }

  // 4. Сталактиты сверху
  for (let i = 0; i < 3; i++) {
    const sx = 22 + i * 42 + (rng() - 0.5) * 12;
    const sh = 14 + rng() * 11;
    const sw = 6 + rng() * 4;
    ctx.fillStyle = '#0D1117';
    ctx.beginPath();
    ctx.moveTo(sx - sw, 0);
    ctx.lineTo(sx + sw, 0);
    ctx.lineTo(sx + (rng() - 0.5) * 3, sh);
    ctx.closePath();
    ctx.fill();
  }

  // 5. 1-2 светящиеся точки (бирюза / золото)
  for (let i = 0; i < 2; i++) {
    const gx = 18 + rng() * (size - 36);
    const gy = 26 + rng() * (size - 48);
    const isTeal = i === 0;
    const glow = ctx.createRadialGradient(gx, gy, 0.5, gx, gy, 7.5);
    glow.addColorStop(0, isTeal ? 'rgba(130, 255, 238, 0.95)' : 'rgba(255, 224, 128, 0.95)');
    glow.addColorStop(0.45, isTeal ? 'rgba(42, 198, 188, 0.38)' : 'rgba(232, 176, 64, 0.36)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(gx, gy, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return c;
}

export function createCaveExitSprite() {
  const size = 192;
  const cx = size / 2;
  const cy = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = mulberry32(281226);

  // 1. Неравномерное золотое гало с лучами
  const halo = ctx.createRadialGradient(cx, cy, 12, cx, cy, 92);
  halo.addColorStop(0, 'rgba(255, 232, 156, 0.62)');
  halo.addColorStop(0.45, 'rgba(255, 192, 76, 0.24)');
  halo.addColorStop(1, 'rgba(255, 180, 60, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.fill();

  const rays = 10;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + (rng() - 0.5) * 0.2;
    const len = 58 + rng() * 32;
    const rGrad = ctx.createLinearGradient(
      cx + Math.cos(a) * 24,
      cy + Math.sin(a) * 24,
      cx + Math.cos(a) * len,
      cy + Math.sin(a) * len
    );
    rGrad.addColorStop(0, 'rgba(255, 226, 138, 0.42)');
    rGrad.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.strokeStyle = rGrad;
    ctx.lineWidth = 3 + rng() * 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }

  // 2. Каменная окантовка + тёплый проём
  ctx.fillStyle = '#2A2D32';
  ctx.beginPath();
  ctx.arc(cx, cy, 31, 0, Math.PI * 2);
  ctx.fill();

  const core = ctx.createRadialGradient(cx, cy, 3, cx, cy, 27);
  core.addColorStop(0, '#FFFDF0');
  core.addColorStop(0.55, '#FFD97D');
  core.addColorStop(1, '#E5A93C');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, 27, 0, Math.PI * 2);
  ctx.fill();

  // 3. Пылинки/искры вокруг выхода
  for (let i = 0; i < 8; i++) {
    const a = rng() * Math.PI * 2;
    const dist = 36 + rng() * 44;
    const px = cx + Math.cos(a) * dist;
    const py = cy + Math.sin(a) * dist;
    const r = 1.4 + rng() * 1.6;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 244, 196, 0.85)' : 'rgba(255, 206, 98, 0.72)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return c;
}
