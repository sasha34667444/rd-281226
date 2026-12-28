// Отрисовка объектов на Canvas

import { organicPath } from './textures/noise.js';

export function drawBoulder(ctx, boulder, tiltY, rockSprites) {
  const { x, y, rx, ry, rot, variant = 0 } = boulder;
  const sprite = rockSprites[variant % rockSprites.length];

  const ratio = rx / Math.max(1, ry);
  const clampedRatio = Math.max(0.8, Math.min(1.25, ratio));
  const areaScale = Math.sqrt(rx * ry);
  const targetW = areaScale * Math.sqrt(clampedRatio) * 1.85;
  const aspect = sprite.height / sprite.width;
  const targetH = targetW * aspect * (0.9 + tiltY * 0.12);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.drawImage(sprite, -targetW / 2, -targetH / 2, targetW, targetH);
  ctx.restore();
}

export function drawCave(ctx, cave, tiltY, caveHoleSprites) {
  const { x, y, rx, variant = 0 } = cave;
  const sprites = Array.isArray(caveHoleSprites) ? caveHoleSprites : [caveHoleSprites];
  const sprite = sprites[variant % sprites.length];

  const targetW = Math.max(rx * 3.3, 190);
  const aspect = sprite.height / sprite.width;
  const targetH = targetW * aspect * (0.96 + tiltY * 0.06);

  ctx.save();
  ctx.translate(x, y);
  ctx.drawImage(sprite, -targetW / 2, -targetH / 2, targetW, targetH);
  ctx.restore();
}

export function drawCaveWall(ctx, wall, tiltY, wallPattern) {
  const { x, y, radius, seed } = wall;
  const ry = radius * tiltY;

  organicPath(ctx, x, y, radius, ry, seed * 0.05, seed, 6, 0.14);
  ctx.fillStyle = wallPattern || '#1E1E1E';
  ctx.fill();
  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

export function drawCaveExit(ctx, exitPortal, tiltY, timeSec, exitSprite) {
  const { x, y, radius } = exitPortal;
  const pulse = 0.94 + Math.sin(timeSec * 3.2) * 0.06;
  const size = radius * 2.8 * pulse;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, tiltY);
  ctx.drawImage(exitSprite, -size / 2, -size / 2, size, size);
  ctx.restore();

  ctx.fillStyle = '#FFE9A8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Выход', x, y + radius * tiltY + 18);
}
