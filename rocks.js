// Текстуры валунов: 3 варианта многоугольников с гранями, трещинами, бликами и тенью

import { mulberry32 } from './noise.js';

const VARIANTS = [
  {
    name: 'wide',
    rx: 68,
    ry: 46,
    vertices: 10,
    rot: -0.04,
    base: '#6f7679',
    light: '#aeb6b8',
    mid: '#7b8386',
    dark: '#3f4548',
    moss: 'rgba(58, 76, 56, 0.34)',
    dentSide: -1,
    dentDepth: 0.05,
    crackMode: 'diag',
    chip: false,
  },
  {
    name: 'tall',
    rx: 56,
    ry: 54,
    vertices: 9,
    rot: 0.05,
    base: '#73787b',
    light: '#b4babd',
    mid: '#808689',
    dark: '#3d4245',
    moss: 'rgba(66, 72, 54, 0.28)',
    dentSide: 1,
    dentDepth: 0.04,
    crackMode: 'vert',
    chip: false,
  },
  {
    name: 'skewed',
    rx: 64,
    ry: 49,
    vertices: 11,
    rot: -0.08,
    base: '#6c7275',
    light: '#b6bec0',
    mid: '#798083',
    dark: '#3b4043',
    moss: 'rgba(54, 68, 56, 0.30)',
    dentSide: 1,
    dentDepth: 0.22,
    crackMode: 'split',
    chip: true,
  },
];

function traceRockPolygon(ctx, cx, cy, rx, ry, count, seed, cfg, rng) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 - Math.PI * 0.85;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);

    let rMod = 0.88 + rng() * 0.22;

    // Лёгкие заломы и выступы без превращения в круг
    if (i % 3 === 0) rMod += 0.06;
    if (i % 4 === 1) rMod -= 0.05;

    // Вариант 3: кособокий с одной вдавленной стороной
    if (cfg.dentDepth > 0) {
      const sideMatch = cfg.dentSide > 0 ? Math.max(0, cosA) : Math.max(0, -cosA);
      const band = Math.exp(-Math.pow((sinA - 0.1) * 2.4, 2));
      rMod -= sideMatch * band * cfg.dentDepth;
    }

    // Небольшое прижимание низа для устойчивости
    const yScale = sinA > 0.5 ? 0.92 : 1.0;

    pts.push({
      x: cx + cosA * rx * rMod,
      y: cy + sinA * ry * yScale * rMod,
    });
  }

  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];

    const mx1 = (prev.x + curr.x) * 0.5;
    const my1 = (prev.y + curr.y) * 0.5;
    const mx2 = (curr.x + next.x) * 0.5;
    const my2 = (curr.y + next.y) * 0.5;

    if (i === 0) {
      ctx.moveTo(mx1, my1);
    }
    // Скругление с лёгким «заломом» в вершине
    ctx.quadraticCurveTo(curr.x, curr.y, (mx1 + mx2) * 0.5, (my1 + my2) * 0.5);
  }
  ctx.closePath();
  return pts;
}

function buildRockVariant(variant, seed) {
  const size = 220;
  const cx = 106;
  const cy = 108;
  const cfg = VARIANTS[variant % VARIANTS.length];
  const rng = mulberry32((seed + variant * 104729) >>> 0);

  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const { rx, ry } = cfg;

  // 1. Тень под камнем (смещена вниз-вправо)
  const shadowGrad = ctx.createRadialGradient(
    cx + 14,
    cy + ry * 0.72,
    rx * 0.2,
    cx + 16,
    cy + ry * 0.76,
    rx * 1.24
  );
  shadowGrad.addColorStop(0, 'rgba(9, 13, 10, 0.44)');
  shadowGrad.addColorStop(0.6, 'rgba(13, 19, 14, 0.20)');
  shadowGrad.addColorStop(1, 'rgba(13, 19, 14, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(cx + 16, cy + ry * 0.76, rx * 1.2, ry * 0.56, 0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(cfg.rot);

  // 2. Силуэт + база
  const polyRng = mulberry32((seed + variant * 3571) >>> 0);
  traceRockPolygon(ctx, 0, 0, rx, ry, cfg.vertices, seed, cfg, polyRng);
  ctx.fillStyle = cfg.base;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // 3. Крупные грани (свет / тень)
  const facetCount = cfg.name === 'wide' ? 4 : 3;
  for (let i = 0; i < facetCount; i++) {
    const isLight = i === 0 || (cfg.chip && i === 1);
    const fx =
      cfg.name === 'wide'
        ? (i - 1.5) * rx * 0.42
        : (rng() - 0.5) * rx * 0.9;
    const fy = (rng() - 0.5) * ry * 0.7;
    const frx = rx * (cfg.name === 'wide' ? 0.52 : 0.42) * (0.8 + rng() * 0.4);
    const fry = ry * (cfg.name === 'tall' ? 0.55 : 0.38) * (0.75 + rng() * 0.35);

    ctx.beginPath();
    ctx.moveTo(fx - frx, fy - fry * 0.3);
    ctx.lineTo(fx + frx * 0.2, fy - fry);
    ctx.lineTo(fx + frx, fy + fry * 0.25);
    ctx.lineTo(fx + frx * 0.1, fy + fry);
    ctx.closePath();

    ctx.fillStyle = isLight
      ? 'rgba(202, 212, 215, 0.22)'
      : 'rgba(30, 35, 39, 0.24)';
    ctx.fill();
  }

  // 4. Мягкие свет сверху-слева и тень снизу-справа по форме
  const lightWash = ctx.createRadialGradient(
    -rx * 0.42,
    -ry * 0.45,
    rx * 0.08,
    -rx * 0.25,
    -ry * 0.25,
    rx * 1.15
  );
  lightWash.addColorStop(0, 'rgba(220, 228, 230, 0.34)');
  lightWash.addColorStop(0.55, 'rgba(180, 190, 194, 0.10)');
  lightWash.addColorStop(1, 'rgba(180, 190, 194, 0)');
  ctx.fillStyle = lightWash;
  ctx.fillRect(-rx * 1.3, -ry * 1.3, rx * 2.6, ry * 2.6);

  const darkWash = ctx.createRadialGradient(
    rx * 0.45,
    ry * 0.48,
    rx * 0.12,
    rx * 0.3,
    ry * 0.32,
    rx * 1.2
  );
  darkWash.addColorStop(0, 'rgba(18, 22, 25, 0.48)');
  darkWash.addColorStop(0.6, 'rgba(22, 26, 30, 0.18)');
  darkWash.addColorStop(1, 'rgba(22, 26, 30, 0)');
  ctx.fillStyle = darkWash;
  ctx.fillRect(-rx * 1.3, -ry * 1.3, rx * 2.6, ry * 2.6);

  // Мелкие пятна грязи/мха у основания
  for (let i = 0; i < 3; i++) {
    const mx = (i - 1) * rx * 0.42 + (rng() - 0.5) * 10;
    const my = ry * (0.68 + rng() * 0.18);
    ctx.fillStyle = cfg.moss;
    ctx.beginPath();
    ctx.ellipse(mx, my, 12 + rng() * 8, 6 + rng() * 4, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Скол с одной стороны (вариант 3)
  if (cfg.chip) {
    const sx = rx * 0.58;
    const sy = -ry * 0.08;
    ctx.beginPath();
    ctx.moveTo(sx + rx * 0.35, sy - ry * 0.25);
    ctx.lineTo(sx - rx * 0.18, sy - ry * 0.05);
    ctx.lineTo(sx + rx * 0.12, sy + ry * 0.32);
    ctx.closePath();
    ctx.fillStyle = 'rgba(218, 226, 228, 0.42)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(24, 28, 32, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // 5. Трещины и царапины (в 2-3 направлениях, не доходя до края)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Царапины на гранях
  ctx.strokeStyle = 'rgba(22, 26, 30, 0.42)';
  ctx.lineWidth = 1.1;
  const scratchAngles = [-0.4, 0.35, 1.15];
  for (let i = 0; i < 6; i++) {
    const ang = scratchAngles[i % scratchAngles.length];
    const x1 = (rng() - 0.5) * rx * 1.1;
    const y1 = (rng() - 0.5) * ry * 0.9;
    const len = 8 + rng() * 11;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
    ctx.stroke();
  }

  // Основные трещины
  ctx.strokeStyle = 'rgba(18, 22, 26, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (cfg.crackMode === 'vert') {
    ctx.moveTo(rx * 0.06, -ry * 0.58);
    ctx.lineTo(-rx * 0.04, -ry * 0.15);
    ctx.lineTo(rx * 0.09, ry * 0.24);
    ctx.lineTo(rx * 0.02, ry * 0.52);
  } else if (cfg.crackMode === 'split') {
    ctx.moveTo(rx * 0.52, -ry * 0.15);
    ctx.lineTo(rx * 0.12, ry * 0.04);
    ctx.lineTo(-rx * 0.28, ry * 0.22);
  } else {
    ctx.moveTo(-rx * 0.42, -ry * 0.24);
    ctx.lineTo(-rx * 0.06, ry * 0.06);
    ctx.lineTo(rx * 0.34, ry * 0.28);
  }
  ctx.stroke();

  // Вторая короткая трещина
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.22, -ry * 0.45);
  ctx.lineTo(rx * 0.04, -ry * 0.24);
  ctx.lineTo(rx * 0.18, -ry * 0.34);
  ctx.stroke();

  // 6. Крапинки-минералы (светлые и тёмные)
  for (let i = 0; i < 24; i++) {
    const px = (rng() - 0.5) * rx * 1.55;
    const py = (rng() - 0.5) * ry * 1.35;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(226, 232, 234, 0.35)' : 'rgba(20, 24, 28, 0.42)';
    ctx.fillRect(px, py, 1.6, 1.6);
  }

  // 7. Блик: основной (65% прозрачности) + второй слабее рядом, на грани
  ctx.save();
  ctx.translate(-rx * 0.36, -ry * 0.36);
  ctx.rotate(cfg.name === 'tall' ? -0.65 : -0.32);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.ellipse(
    0,
    0,
    cfg.name === 'tall' ? rx * 0.16 : rx * 0.26,
    cfg.name === 'tall' ? ry * 0.30 : ry * 0.12,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(-rx * 0.12, -ry * 0.52);
  ctx.rotate(-0.18);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.12, ry * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Тонкий прерывистый блик по верхне-левому краю
  ctx.strokeStyle = 'rgba(235, 242, 244, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.92, ry * 0.92, 0, Math.PI * 1.12, Math.PI * 1.68);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();

  // 8. Тёмная обводка только снизу-справа (где тень)
  const rimRng = mulberry32((seed + variant * 3571) >>> 0);
  traceRockPolygon(ctx, 0, 0, rx, ry, cfg.vertices, seed, cfg, rimRng);
  const rimGrad = ctx.createLinearGradient(-rx, -ry, rx, ry);
  rimGrad.addColorStop(0, 'rgba(20, 24, 28, 0)');
  rimGrad.addColorStop(0.45, 'rgba(20, 24, 28, 0.15)');
  rimGrad.addColorStop(0.75, 'rgba(14, 18, 22, 0.78)');
  rimGrad.addColorStop(1, 'rgba(10, 13, 16, 0.92)');
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.restore();

  return c;
}

export function createRockSprites(seed = 281226) {
  return [0, 1, 2].map((variant) => buildRockVariant(variant, seed));
}

export function createRockSprite(seed = 281226) {
  return buildRockVariant(0, seed);
}
