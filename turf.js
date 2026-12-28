// Текстура дёрна (turf) 512x512 — подложка + детали с wrap-around

import {
  mulberry32,
  drawWrappedEllipse,
  drawWrappedBlob,
  drawWrappedBlade,
} from './noise.js';

export function createTurfTile(seed = 281226) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);

  // 1. База и крупные мягкие пятна
  ctx.fillStyle = '#5B7A3A';
  ctx.fillRect(0, 0, size, size);

  const basePools = [
    { color: 'rgba(62, 92, 46, 0.24)', count: 6 },
    { color: 'rgba(91, 122, 58, 0.22)', count: 6 },
    { color: 'rgba(107, 138, 69, 0.16)', count: 5 },
    { color: 'rgba(122, 155, 78, 0.12)', count: 4 },
  ];
  for (const pool of basePools) {
    for (let i = 0; i < pool.count; i++) {
      const rx = 68 + rng() * 92;
      const ry = rx * (0.42 + rng() * 0.34);
      drawWrappedBlob(
        ctx,
        size,
        rng() * size,
        rng() * size,
        rx,
        ry,
        rng() * Math.PI * 2,
        rng() * 100,
        5 + Math.floor(rng() * 3),
        0.22,
        pool.color
      );
    }
  }

  // Тёмные провалы глубины
  for (let i = 0; i < 14; i++) {
    const rx = 26 + rng() * 44;
    const ry = rx * (0.48 + rng() * 0.35);
    drawWrappedBlob(
      ctx,
      size,
      rng() * size,
      rng() * size,
      rx,
      ry,
      rng() * Math.PI * 2,
      rng() * 100,
      4 + Math.floor(rng() * 3),
      0.24,
      'rgba(44, 67, 33, 0.28)'
    );
  }

  // 2. Детали: штрихи, запятые, пучки и овалы
  const totalDetails = 220;
  for (let i = 0; i < totalDetails; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const kindRoll = rng();
    const angle = rng() * Math.PI * 2;

    if (i % 6 === 0) {
      const blades = 3 + Math.floor(rng() * 2);
      const baseAngle = -Math.PI * 0.5 + (rng() - 0.5) * 1.4;
      for (let b = 0; b < blades; b++) {
        const spread = (b / (blades - 1) - 0.5) * 0.72 + (rng() - 0.5) * 0.14;
        const len = 7 + rng() * 7;
        const curve = (rng() - 0.5) * 4.5;
        drawWrappedBlade(
          ctx,
          size,
          x,
          y,
          len,
          1.4 + rng() * 0.7,
          baseAngle + spread,
          curve,
          'rgba(52, 77, 38, 0.72)',
          'rgba(138, 170, 90, 0.26)',
          'rgba(34, 52, 26, 0.42)'
        );
      }
      continue;
    }

    if (kindRoll < 0.34) {
      const len = 5 + rng() * 9;
      const curve = (rng() - 0.5) * 5;
      const shade =
        rng() < 0.45
          ? 'rgba(62, 92, 46, 0.52)'
          : rng() < 0.8
            ? 'rgba(91, 122, 58, 0.48)'
            : 'rgba(122, 155, 78, 0.34)';
      drawWrappedBlade(
        ctx,
        size,
        x,
        y,
        len,
        1.3 + rng() * 1.1,
        angle,
        curve,
        shade,
        'rgba(148, 180, 98, 0.22)',
        'rgba(38, 58, 29, 0.30)'
      );
    } else if (kindRoll < 0.76) {
      const rx = 3.5 + rng() * 6.5;
      const ry = rx * (0.38 + rng() * 0.32);
      const fill =
        rng() < 0.5 ? 'rgba(62, 92, 46, 0.34)' : 'rgba(108, 140, 70, 0.24)';
      drawWrappedEllipse(ctx, size, x, y, rx, ry, angle, fill);
      drawWrappedEllipse(
        ctx,
        size,
        x - rx * 0.25,
        y - ry * 0.35,
        rx * 0.55,
        ry * 0.32,
        angle,
        'rgba(154, 186, 102, 0.16)'
      );
    } else {
      const rx = 10 + rng() * 10;
      const ry = rx * (0.45 + rng() * 0.28);
      drawWrappedBlob(
        ctx,
        size,
        x,
        y,
        rx,
        ry,
        angle,
        rng() * 100,
        4,
        0.18,
        'rgba(55, 82, 41, 0.22)'
      );
    }
  }

  // Редкие блики и мусор/земля
  for (let i = 0; i < 26; i++) {
    drawWrappedEllipse(
      ctx,
      size,
      rng() * size,
      rng() * size,
      1.6 + rng() * 2.2,
      1.0 + rng() * 1.1,
      rng() * Math.PI,
      'rgba(158, 190, 106, 0.28)'
    );
  }

  for (let i = 0; i < 3; i++) {
    drawWrappedEllipse(
      ctx,
      size,
      rng() * size,
      rng() * size,
      3.5 + rng() * 2.8,
      2.2 + rng() * 1.8,
      rng() * Math.PI,
      'rgba(90, 70, 50, 0.55)'
    );
  }

  for (let i = 0; i < 24; i++) {
    drawWrappedEllipse(
      ctx,
      size,
      rng() * size,
      rng() * size,
      1.0 + rng() * 1.0,
      1.0,
      0,
      'rgba(32, 48, 25, 0.42)'
    );
  }

  return c;
}
